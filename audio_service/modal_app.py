"""AngelsCloud audio. Only Django signs job descriptors and R2 object URLs."""
import hashlib
import hmac
import io
import json
import math
import os
import subprocess
import time
from urllib.parse import urlsplit

import modal

app = modal.App("angelscloud-audio")
auth = modal.Secret.from_name("angelscloud-audio-auth")
base = (modal.Image.debian_slim(python_version="3.12")
        .apt_install("ffmpeg", "libsndfile1")
        .pip_install("requests>=2.32", "fastapi[standard]>=0.115", "numpy<2.4",
                     "soundfile>=0.13", "librosa>=0.11", "pyloudnorm>=0.1.1"))
stems_image = (base.pip_install("torch==2.5.1+cpu", "torchaudio==2.5.1+cpu",
                               extra_index_url="https://download.pytorch.org/whl/cpu")
               .pip_install("demucs==4.0.1")
               .run_commands("python -c \"from demucs.pretrained import get_model; get_model('htdemucs')\""))
FILES = {"master": ["master"], "metadata": [], "stems": ["vocals", "drums", "bass", "other"]}


def validate(payload):
    if not isinstance(payload, dict):
        return False
    signature = payload.pop("signature", "")
    expected = hmac.new(os.environ["AUDIO_SIGNING_KEY"].encode(),
                        json.dumps(payload, sort_keys=True).encode(), hashlib.sha256).hexdigest()
    if not isinstance(signature, str) or not hmac.compare_digest(signature, expected):
        return False
    if abs(time.time() - payload["ts"]) > 600 or payload["kind"] not in FILES:
        return False
    if sorted(payload["targets"]) != sorted(FILES[payload["kind"]]):
        return False
    for url in [payload["source"], *payload["targets"].values()]:
        parsed = urlsplit(url)
        if parsed.scheme != "https" or not (parsed.hostname or "").endswith(".r2.cloudflarestorage.com"):
            return False
    return True


def decode(url):
    import numpy as np
    import requests
    with requests.get(url, timeout=50, stream=True, allow_redirects=False) as res:
        if res.status_code != 200:
            raise ValueError("No se pudo leer el audio.")
        content = bytearray()
        for block in res.iter_content(1024 * 512):
            content.extend(block)
            if len(content) > 100 * 1024 * 1024:
                raise ValueError("Archivo demasiado grande.")
    data = subprocess.run(
        ["ffmpeg", "-v", "error", "-nostdin", "-protocol_whitelist", "pipe",
         "-i", "pipe:0", "-vn", "-t", "601", "-ac", "2", "-ar", "44100",
         "-f", "f32le", "pipe:1"], input=bytes(content), capture_output=True,
        timeout=100, check=True,
    ).stdout
    pcm = np.frombuffer(data, dtype="<f4").reshape(-1, 2)
    if not 44100 <= len(pcm) <= 600 * 44100 or not np.isfinite(pcm).all():
        raise ValueError("Se requiere audio válido de 1 segundo a 10 minutos.")
    return pcm.copy()


def upload(samples, url):
    import requests
    import soundfile as sf
    buf = io.BytesIO()
    sf.write(buf, samples, 44100, format="WAV", subtype="PCM_24")
    response = requests.put(url, data=buf.getvalue(), headers={"Content-Type": "audio/wav"},
                            timeout=120, allow_redirects=False)
    if response.status_code not in (200, 201, 204):
        raise ValueError("No se pudo guardar el resultado.")


@app.function(image=stems_image, cpu=2, memory=4096, timeout=1200, max_containers=1, scaledown_window=5)
def separate(source, targets):
    import torch
    from demucs.apply import apply_model
    from demucs.pretrained import get_model
    torch.set_num_threads(2)
    model = get_model("htdemucs").eval()
    wav = torch.from_numpy(decode(source)).T
    ref = wav.mean(0)
    scale = ref.std().clamp_min(1e-8)
    with torch.inference_mode():
        parts = apply_model(model, ((wav - ref.mean()) / scale)[None],
                            device="cpu", shifts=0, split=True, progress=False)[0]
    for key, part in zip(model.sources, parts, strict=True):
        upload((part * scale + ref.mean()).T.numpy(), targets[key])
    return {}


def render(payload):
    import numpy as np
    import pyloudnorm as pyln
    if payload["kind"] == "stems":
        return separate.remote(payload["source"], payload["targets"])
    pcm = decode(payload["source"])
    meter = pyln.Meter(44100)
    lufs = meter.integrated_loudness(pcm)
    if not math.isfinite(lufs):
        raise ValueError("Audio sin señal.")
    if payload["kind"] == "master":
        gain = 10 ** ((-14 - lufs) / 20)
        scaled = pcm * gain
        # A smooth knee confines peaks without hard clipping.
        amp = np.abs(scaled)
        mastered = np.sign(scaled) * np.where(amp < .8, amp, .8 + .09 * np.tanh((amp - .8) / .09))
        upload(mastered, payload["targets"]["master"])
        return {"input_lufs": str(round(float(lufs), 2)),
                "output_lufs": str(round(float(meter.integrated_loudness(mastered)), 2))}
    import librosa
    mono = pcm.mean(axis=1)[::2]
    tempo, _ = librosa.beat.beat_track(y=mono, sr=22050)
    chroma = librosa.feature.chroma_stft(y=mono, sr=22050)
    note = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"][int(chroma.mean(axis=1).argmax())]
    return {"bpm": str(round(float(np.atleast_1d(tempo)[0]), 2)),
            "duration": str(round(len(pcm) / 44100, 3)), "lufs": str(round(float(lufs), 2)),
            "musical_key": note}


@app.function(image=base, secrets=[auth], timeout=1350, max_containers=2, scaledown_window=5)
@modal.fastapi_endpoint(method="POST", docs=False)
def process(payload: dict) -> dict:
    from fastapi import HTTPException
    if not validate(payload):
        raise HTTPException(status_code=403, detail="Firma no válida.")
    try:
        return {"ok": True, "metrics": render(payload)}
    except Exception:  # noqa: BLE001 - respuesta genérica sin filtrar detalles
        raise HTTPException(status_code=422, detail="No se pudo procesar el audio.") from None
