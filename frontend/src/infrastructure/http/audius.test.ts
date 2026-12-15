import { afterEach, describe, expect, it, vi } from 'vitest'
import { discoveryUrl, exploreAudius, publicTrack } from './audius'

const sample = {
  track_id: 42, id: 'songA', title: 'Río', user: { name: 'Dúo', handle: 'duo' },
  genre: 'Latin', duration: 225, permalink: '/duo/rio', play_count: 7, release_date: '2026-12-01',
  is_available: true, is_streamable: true, is_stream_gated: false,
  is_unlisted: false, is_delete: false, access: { stream: true },
}
afterEach(() => vi.unstubAllGlobals())

describe('descubrimiento de música pública', () => {
  it('separa el ID del reproductor de los códigos de AngelsCloud y atribuye la obra', () => {
    expect(publicTrack(sample)).toMatchObject({
      id: -42, artist_name: 'Dúo', audio: 'https://api.audius.co/v1/tracks/songA/stream',
      audius: { url: 'https://audius.co/duo/rio', artistUrl: 'https://audius.co/duo' },
    })
  })
  it.each([
    { is_streamable: false }, { is_stream_gated: true }, { is_available: false },
    { is_unlisted: true }, { is_delete: true }, { allowed_api_keys: ['restricted'] },
    { access: { stream: false } }, { id: '../invalid' }, { permalink: '//other.example' },
  ])('omite pistas restringidas o datos inválidos %j', patch => {
    expect(publicTrack({ ...sample, ...patch })).toBeNull()
  })
  it('convierte las categorías locales en filtros y mantiene la búsqueda como texto', () => {
    expect(discoveryUrl({ genre: 'hiphop' }).searchParams.get('genre')).toBe('Hip-Hop/Rap')
    expect(discoveryUrl({ feed: 'underground' }).pathname).toBe('/v1/tracks/trending/underground')
    const url = discoveryUrl({ q: 'sol & mar', genre: 'afro_house' })
    expect(url.pathname).toBe('/v1/tracks/search')
    expect(url.searchParams.get('query')).toBe('sol & mar afro house')
  })
  it('no envía credenciales y restaura el orden de los marcadores disponibles', async () => {
    const b = { ...sample, id: 'songB', track_id: 43 }
    const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [sample,b,sample] }) })
    vi.stubGlobal('fetch', request)
    const out = await exploreAudius({ ids: ['songB','songA','removed'] }, new AbortController().signal)
    expect(out.map(t => t.id)).toEqual([-43,-42])
    expect(request.mock.calls[0][1].credentials).toBe('omit')
    expect(request.mock.calls[0][1].headers).toBeUndefined()
    expect(request.mock.calls[0][0].searchParams.getAll('id')).toEqual(['songB','songA','removed'])
  })
})
