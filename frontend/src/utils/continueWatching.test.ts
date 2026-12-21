import { expect, test } from 'bun:test'
import { nextEpisode, ticksOf } from './continueWatching'

const season = (n: number, count: number, air = '2020-01-01') => ({ season_number: n, episode_count: count, air_date: air }) as Season
const show = {
    seasons: [season(0, 3), season(1, 8), season(2, 10), season(3, 6, '2999-01-01')],
    last_episode_to_air: { season_number: 2, episode_number: 6 },
} as ShowDetailsProps
const old = (seasons: number[], counts?: number[]) => ({ show, watched: { watched_seasons: seasons, episode_counts: counts } as WatchedProps })
const ticked = (episodes: Record<string, number[]>) => ({ show, watched: { watched_seasons: [], episodes } as unknown as WatchedProps })

test('old rows read as "watched up to N"; a missing count means the whole season', () => {
    expect([...ticksOf(old([1, 2], [8, 3])).get(2)!]).toEqual([1, 2, 3])
    expect(ticksOf(old([1])).get(1)!.size).toBe(8)
    expect(nextEpisode(old([1, 2], [8, 3]))).toEqual({ season: 2, episode: 4, seasonAired: 6, seasonWatched: 3 })
})

test('per-episode ticks: up next is the first gap, and future episodes never count', () => {
    expect(nextEpisode(ticked({ 1: [1, 2, 3, 4, 5, 6, 7, 8], 2: [1, 2, 4, 5] }))).toEqual({ season: 2, episode: 3, seasonAired: 6, seasonWatched: 4 })
    expect(nextEpisode(ticked({ 2: [1, 2, 3, 4, 5, 6, 7] }))).toBeNull()
})

test('starting later than S1 does not send you back to S1', () => {
    expect(nextEpisode(ticked({ 2: [1, 2] }))?.season).toBe(2)
})
