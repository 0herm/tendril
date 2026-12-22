import { detailsOf } from '@/utils/library'

type WatchedDetail = { item: WatchedProps; details: MovieDetailsProps } | { item: WatchedProps; details: ShowDetailsProps }

export async function watchedDetails(watched: WatchedProps[]): Promise<WatchedDetail[]> {
    const rows = await Promise.all(
        watched.map(async (item) => {
            const details = await detailsOf(item)
            return details ? ({ item, details } as WatchedDetail) : null
        }),
    )
    return rows.filter((r) => r !== null)
}

function episodesOf(item: WatchedProps, d: ShowDetailsProps) {
    if (item.episodes) return Object.values(item.episodes).reduce((n, eps) => n + eps.length, 0)
    if ((item.episode_counts ?? []).length > 0) return item.episode_counts!.reduce((a, b) => a + b, 0)
    return (item.watched_seasons ?? []).reduce((n, s) => n + (d.seasons.find((x) => x.season_number === s)?.episode_count ?? 0), 0)
}

export function watchTotals(rows: WatchedDetail[]) {
    let minutes = 0,
        episodes = 0,
        movies = 0,
        shows = 0
    let top: { id: number; name: string; episodes: number } | null = null
    for (const { item, details: d } of rows) {
        if (!('first_air_date' in d)) {
            movies++
            minutes += d.runtime ?? 0
            continue
        }
        const eps = episodesOf(item, d)
        if (!eps) continue
        shows++
        episodes += eps
        minutes += (d.episode_run_time?.[0] ?? d.last_episode_to_air?.runtime ?? 45) * eps
        if (!top || eps > top.episodes) top = { id: d.id, name: d.name, episodes: eps }
    }
    return { minutes, episodes, movies, shows, top }
}
