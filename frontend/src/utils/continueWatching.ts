import { getContinueWatching, setEpisodes } from '@/utils/queries'
import { getDetailsShow, getSeasonEpisodes } from '@/utils/tmdbApi'

type TrackedShow = { show: ShowDetailsProps; watched: WatchedProps }
export type UpNext = TrackedShow & { season: number; episode: number; seasonAired: number; seasonWatched: number; ep: Episode | null }
export type Ticks = Map<number, Set<number>>

export async function getTrackedShows(): Promise<TrackedShow[]> {
    const { data } = await getContinueWatching()
    const rows = await Promise.all(
        (data ?? []).map(async (watched) => {
            const { data: show } = await getDetailsShow(watched.tmdb_id, false)
            return show ? { show, watched } : null
        }),
    )
    return rows.filter((r) => r !== null)
}

export function airedIn(show: ShowDetailsProps, seasonNumber: number) {
    const s = show.seasons.find((x) => x.season_number === seasonNumber)
    const last = show.last_episode_to_air
    if (!s?.air_date || new Date(s.air_date) > new Date() || !last) return 0
    if (seasonNumber > last.season_number) return 0
    return seasonNumber === last.season_number ? last.episode_number : s.episode_count
}

const upTo = (n: number) => new Set(Array.from({ length: n }, (_, i) => i + 1))

export function ticksOf({ show, watched }: TrackedShow): Ticks {
    if (watched.episodes) return new Map(Object.entries(watched.episodes).map(([s, eps]) => [Number(s), new Set(eps)]))
    const counts = watched.episode_counts ?? []
    return new Map((watched.watched_seasons ?? []).map((s, i) => [s, upTo(counts[i] ?? airedIn(show, s))]))
}

export function nextEpisode(t: TrackedShow) {
    const ticks = ticksOf(t)
    const from = Math.min(...ticks.keys())
    const seasons = t.show.seasons.filter((s) => s.season_number > 0 && s.season_number >= from).sort((a, b) => a.season_number - b.season_number)
    for (const s of seasons) {
        const aired = airedIn(t.show, s.season_number)
        const seen = ticks.get(s.season_number) ?? new Set()
        for (let e = 1; e <= aired; e++) {
            if (!seen.has(e)) {
                return { season: s.season_number, episode: e, seasonAired: aired, seasonWatched: [...seen].filter((x) => x <= aired).length }
            }
        }
    }
    return null
}

export async function withEpisode(t: TrackedShow): Promise<UpNext | null> {
    const next = nextEpisode(t)
    if (!next) return null
    const { data } = await getSeasonEpisodes(t.show.id, next.season)
    return { ...t, ...next, ep: data?.episodes?.find((e) => e.episode_number === next.episode) ?? null }
}

export async function getUpNext(tracked: TrackedShow[]): Promise<UpNext[]> {
    return (await Promise.all(tracked.map(withEpisode))).filter((u) => u !== null)
}

export async function saveTicks(show: ShowDetailsProps, ticks: Ticks) {
    const episodes = Object.fromEntries([...ticks].map(([s, eps]) => [String(s), [...eps]]))
    return setEpisodes(show.id, show.name, show.number_of_seasons, show.status, episodes)
}

export async function markUpNext(u: UpNext): Promise<WatchedProps | null> {
    const ticks = ticksOf(u)
    ticks.set(u.season, new Set([...(ticks.get(u.season) ?? []), u.episode]))
    const { data, error } = await saveTicks(u.show, ticks)
    if (error) {
        console.error(error)
        return null
    }
    return data
}
