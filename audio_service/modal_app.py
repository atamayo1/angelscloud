"""AngelsCloud Audio Service (Modal).

Deploy:
    pip install modal
    modal token new
    modal deploy audio_service/modal_app.py

Heavy audio ML (demucs stems + mastering + analysis) runs here, isolated from
the Django/Heroku backend to keep its slug small. The Django Celery task calls
`POST {AUDIO_SERVICE_URL}/process` with JSON:
    {"kind": "master|stems|metadata", "audio_url": "...", "job_id": 123}
and expects a JSON object mapping output names to downloadable URLs.
"""
from __future__ import annotations

import io
import os

import modal

app = modal.App("angelscloud-audio")

image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("ffmpeg")
    .pip_install(
        "demucs==4.0.1",
        "librosa>=0.10",
        "pedalboard>=0.9",
        "pyloudnorm>=0.1.1",
        "soundfile>=0.12",
        "numpy",
        "boto3>=1.34",
        "requests>=2.32",
        "fastapi[standard]>=0.115",
    )
)

TARGET_LUFS = -14.0

R2_ENDPOINT = os.environ.get("R2_ENDPOINT_URL", "")
R2_BUCKET = os.environ.get("R2_BUCKET", "")
R2_PUBLIC_BASE = os.environ.get("R2_PUBLIC_BASE", "")


def _r2_client():
    import boto3

    return boto3.client(
        "s3",
        endpoint_url=R2_ENDPOINT,
        aws_access_key_id=os.environ.get("R2_ACCESS_KEY_ID", ""),
        aws_secret_access_key=os.environ.get("R2_SECRET_ACCESS_KEY", ""),
        region_name=os.environ.get("R2_REGION", "auto"),
    )


def _upload(data: bytes, key: str, content_type: str = "audio/wav") -> str:
    """Upload to R2 and return a downloadable URL."""
    if not R2_BUCKET:
        # Dev fallback: return a data URL is impractical; return empty marker.
        return ""
    client = _r2_client()
    client.put_object(
        Bucket=R2_BUCKET, Key=key, Body=data, ContentType=content_type
    )
    if R2_PUBLIC_BASE:
        return f"{R2_PUBLIC_BASE.rstrip('/')}/{key}"
    return client.generate_presigned_url(
        "get_object",
        Params={"Bucket": R2_BUCKET, "Key": key},
        ExpiresIn=3600,
    )


@app.function(image=image, gpu="T4", timeout=600)
def separate_stems(audio_bytes: bytes, job_id: int) -> dict[str, str]:
    """Separate a track into vocals/drums/bass/other using demucs."""
    import torch
    from demucs.apply import apply_model
    from demucs.audio import save_audio
    from demucs.pretrained import get_model
    from demucs.separate import load_track

    model = get_model("htdemucs")
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model.to(device)
    wav = load_track(io.BytesIO(audio_bytes), model.audio_channels, model.samplerate)
    ref = wav.mean(0)
    wav = (wav - ref.mean()) / (ref.std() + 1e-8)
    sources = apply_model(model, wav[None], device=device, progress=True)[0]
    sources = sources * ref.std() + ref.mean()

    outputs: dict[str, str] = {}
    for name, source in zip(model.sources, sources, strict=False):
        buf = io.BytesIO()
        save_audio(source.cpu(), buf, model.samplerate)
        url = _upload(buf.getvalue(), f"outputs/{job_id}/stems/{name}.wav")
        outputs[name] = url
    return outputs


@app.function(image=image, timeout=300)
def master_audio(audio_bytes: bytes, job_id: int) -> dict[str, str]:
    """Loudness-normalize + limit to deliver a streaming-ready master."""
    import numpy as np
    import pyloudnorm as pyln
    import soundfile as sf
    from pedalboard import Compressor, Gain, Limiter, Pedalboard

    data, rate = sf.read(io.BytesIO(audio_bytes), always_2d=True)
    mono = data.mean(axis=1)
    meter = pyln.Meter(rate)
    loudness = meter.integrated_loudness(mono)
    gain_db = TARGET_LUFS - loudness if np.isfinite(loudness) else 0.0

    board = Pedalboard(
        [Gain(gain_db=gain_db), Compressor(threshold_db=-18, ratio=2.5), Limiter()]
    )
    processed = board(data.T, rate).T

    buf = io.BytesIO()
    sf.write(buf, processed, rate, format="WAV")
    url = _upload(buf.getvalue(), f"outputs/{job_id}/master.wav")
    return {"master": url, "input_lufs": str(round(float(loudness), 2))}


@app.function(image=image, timeout=300)
def analyze_audio(audio_bytes: bytes, job_id: int) -> dict[str, str]:
    """Extract BPM, estimated key, duration and LUFS."""
    import librosa
    import numpy as np
    import pyloudnorm as pyln
    import soundfile as sf

    data, rate = sf.read(io.BytesIO(audio_bytes), always_2d=True)
    mono = data.mean(axis=1)
    tempo, _ = librosa.beat.beat_track(y=mono, sr=rate)
    chroma = librosa.feature.chroma_cqt(y=mono, sr=rate)
    key_index = int(np.argmax(chroma.mean(axis=1)))
    keys = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    meter = pyln.Meter(rate)
    loudness = meter.integrated_loudness(mono)
    return {
        "bpm": str(round(float(np.atleast_1d(tempo)[0]), 2)),
        "musical_key": keys[key_index],
        "duration": str(round(len(mono) / rate, 2)),
        "lufs": str(round(float(loudness), 2)),
    }


@app.function(image=image, timeout=600)
@modal.fastapi_endpoint(method="POST")
def process(payload: dict) -> dict:
    """HTTP entrypoint called by the Django Celery task."""
    import requests

    kind = payload.get("kind", "master")
    job_id = int(payload.get("job_id", 0))
    audio_url = payload.get("audio_url", "")
    if not audio_url:
        return {"error": "audio_url requerido"}

    audio_bytes = requests.get(audio_url, timeout=120).content

    if kind == "stems":
        return separate_stems.remote(audio_bytes, job_id)
    if kind == "metadata":
        return analyze_audio.remote(audio_bytes, job_id)
    if kind == "master":
        return master_audio.remote(audio_bytes, job_id)
    return {"error": f"kind no soportado: {kind}"}


@app.local_entrypoint()
def main() -> None:  # pragma: no cover
    print("Deploy with: modal deploy audio_service/modal_app.py")
