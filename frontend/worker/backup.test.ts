import { expect, test } from 'bun:test'
import { parseBackup } from './backup'

test('rejects files that are not Tendril backups', () => {
    expect(parseBackup(null)).toEqual({ error: 'That file isn’t a Tendril backup.' })
    expect(parseBackup({ app: 'other', version: 1 })).toHaveProperty('error')
    expect(parseBackup({ app: 'tendril', version: 2 })).toHaveProperty('error')
})

test('keeps good rows, drops bad ones and duplicates, cleans fields', () => {
    const r = parseBackup({
        app: 'tendril',
        version: 1,
        settings: { region: 'NO', language: 'en-GB', timezone: 'Europe/Oslo; DROP TABLE Users', include_adult: 'yes', streaming_providers: [8, -1, 'x'] },
        watched: [
            { tmdb_id: 95396, type: 'show', name: ' Severance ', rating: 9, episodes: { 1: [1, 2, 0, 'x'], abc: [1] }, watched_seasons: [1] },
            { tmdb_id: 95396, type: 'show', name: 'Duplicate' },
            { tmdb_id: -5, type: 'movie', name: 'Bad id' },
            { tmdb_id: 1, type: 'book', name: 'Bad type' },
        ],
        lists: [{ name: 'Comfort', items: [{ tmdb_id: 1, type: 'movie' }, { tmdb_id: 'x' }] }, { watchlist: true, items: [] }, 'junk'],
        follows: [{ id: 263, name: 'The Dark Knight Collection' }, { id: 0, name: 'Bad' }, { id: 5 }],
    })
    if ('error' in r) throw new Error(r.error)
    expect(r.data.settings).toEqual({ region: 'NO', language: 'en-GB', streaming_providers: [8] })
    expect(r.data.watched).toHaveLength(1)
    expect(r.data.watched[0]).toMatchObject({ name: 'Severance', rating: null, episodes: { 1: [1, 2] } })
    expect(r.data.follows).toEqual([{ id: 263, name: 'The Dark Knight Collection' }])
    expect(r.data.lists.map((l) => [l.name, l.watchlist, l.items.length])).toEqual([
        ['Comfort', false, 1],
        ['Watchlist', true, 0],
    ])
})

test('older backups without follows still parse', () => {
    const r = parseBackup({ app: 'tendril', version: 1, watched: [], lists: [] })
    if ('error' in r) throw new Error(r.error)
    expect(r.data.follows).toEqual([])
})
