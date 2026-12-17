import { ago, type Db } from './db'
import { sendPush, type PushSubscriptionJSON, type VapidKeys } from './push'

export type NotifyEnv = { TMDB_ACCESS_TOKEN: string; VAPID_PUBLIC_KEY: string; VAPID_PRIVATE_KEY: string; ORIGIN: string }

export const SLOTS = 72
const SLOT_MINUTES = 5

type Payload = { title: string; body: string; url: string }
type TmdbMovie = { title: string; status: string; release_date: string; belongs_to_collection: { id: number; name: string } | null }
type TmdbCollection = { name: string; parts: { id: number; title: string; release_date: string | null }[] }
type TmdbShow = {
    name: string; status: string; number_of_seasons: number
    next_episode_to_air: { air_date: string; season_number: number } | null
    last_episode_to_air: { season_number: number; episode_number: number } | null
    seasons: { season_number: number; air_date: string | null; episode_count: number }[]
}
type MediaRow = { tmdb_id: number; type: MediaType; added_at: string }
type WatchedRow = Pick<WatchedProps, 'tmdb_id' | 'type' | 'name' | 'total_seasons' | 'show_status' | 'watched_seasons' | 'episode_counts' | 'added_at'>

const daysAgo = (date: string) => (Date.now() - new Date(date).getTime()) / 86_400_000

export async function runChecks(db: Db, env: NotifyEnv, now = Date.now()): Promise<number> {
    const slot = Math.floor(now / (SLOT_MINUTES * 60_000)) % SLOTS
    const users = await db.query<{ id: number; language: string; subscription: string | null }>('SELECT id, language, subscription FROM Users ORDER BY id LIMIT 1')
    const logRows = await db.query<{ key: string }>('SELECT type || \':\' || tmdb_id || \':\' || COALESCE(meta, \'\') AS key FROM NotificationLog WHERE tmdb_id IS NOT NULL')
    const mediaRows = await db.query<MediaRow>('SELECT tmdb_id, type, added_at FROM Media')
    const watchedRows = await db.query<WatchedRow>('SELECT tmdb_id, type, name, total_seasons, show_status, watched_seasons, episode_counts, added_at FROM Watched')
    const failed = [users, logRows, mediaRows, watchedRows].find((r) => r.error)
    if (failed) throw new Error(failed.error!)

    const user = users.data![0]
    const sentKeys = new Set(logRows.data!.map((r) => r.key))
    const media = mediaRows.data!
    const watched = watchedRows.data!
    let subscription: PushSubscriptionJSON | null = null
    try { subscription = user?.subscription ? JSON.parse(user.subscription) : null } catch { subscription = null }
    const vapid: VapidKeys = {
        publicKey: env.VAPID_PUBLIC_KEY,
        privateKey: env.VAPID_PRIVATE_KEY,
        subject: env.ORIGIN.startsWith('https://') ? env.ORIGIN : 'mailto:admin@tendril.local',
    }

    let fetches = 0
    async function tmdb<T>(path: string): Promise<T | null> {
        fetches++
        const res = await fetch(`https://api.themoviedb.org/3/${path}?language=${user?.language ?? 'en-GB'}`, {
            headers: { Authorization: `Bearer ${env.TMDB_ACCESS_TOKEN}` },
        })
        return res.ok ? res.json() as Promise<T> : null
    }

    let sent = 0
    const wasSent = (type: string, tmdbId: number, meta = '') => sentKeys.has(`${type}:${tmdbId}:${meta}`)
    async function notify(type: string, tmdbId: number | null, payload: Payload, meta?: string) {
        if (subscription && env.VAPID_PRIVATE_KEY) {
            try {
                await sendPush(subscription, JSON.stringify(payload), vapid)
            } catch (err) {
                console.error(err)
                if (err instanceof Error && /Push failed: (404|410)/.test(err.message)) {
                    subscription = null
                    await db.query('UPDATE Users SET subscription = NULL WHERE id = $1', [user.id])
                } else {
                    return
                }
            }
        }
        await db.query(
            'INSERT INTO NotificationLog (type, tmdb_id, meta, notif_title, notif_body, notif_url) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING',
            [type, tmdbId, meta ?? null, payload.title, payload.body, payload.url]
        )
        sentKeys.add(`${type}:${tmdbId}:${meta ?? ''}`)
        sent++
    }

    const inSlot = (id: number) => id % SLOTS === slot
    const listed = new Map(media.map((m) => [m.tmdb_id, m]))
    const watchedById = new Map(watched.map((w) => [w.tmdb_id, w]))
    const movieIds = new Set([...media, ...watched].filter((r) => r.type === 'movie').map((r) => r.tmdb_id))
    const showIds = new Set([...media, ...watched].filter((r) => r.type === 'show').map((r) => r.tmdb_id))
    const checkedCollections = new Set<number>()

    for (const id of [...movieIds].filter(inSlot)) {
        const movie = await tmdb<TmdbMovie>(`movie/${id}`)
        if (!movie) continue
        const url = `/movie?id=${id}`

        if (listed.has(id) && movie.status === 'Released' && !wasSent('movie_released', id)) {
            const age = daysAgo(movie.release_date)
            if (age >= 0 && age <= 7) {
                await notify('movie_released', id, { title: 'Now Available', body: `${movie.title} has been released — it's on your watchlist!`, url })
            }
        }

        if (listed.has(id) && movie.release_date) {
            const daysUntil = -daysAgo(movie.release_date)
            if (daysUntil >= 0 && daysUntil <= 3 && !wasSent('upcoming_movie', id, movie.release_date)) {
                const date = new Date(movie.release_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
                await notify('upcoming_movie', id, { title: 'Coming Soon', body: `${movie.title} releases on ${date}`, url }, movie.release_date)
            }
        }

        const collectionId = movie.belongs_to_collection?.id
        if (collectionId && !checkedCollections.has(collectionId)) {
            checkedCollections.add(collectionId)
            const collection = await tmdb<TmdbCollection>(`collection/${collectionId}`)
            for (const part of collection?.parts ?? []) {
                if (movieIds.has(part.id) || !part.release_date || wasSent('collection_movie', part.id)) continue
                const age = daysAgo(part.release_date)
                if (age < 0 || age > 7) continue
                await notify('collection_movie', part.id, {
                    title: 'New Collection Movie Released', body: `${part.title} is out — part of ${collection!.name}`, url: `/movie?id=${part.id}`,
                })
            }
        }
    }

    for (const id of [...showIds].filter(inSlot)) {
        const show = await tmdb<TmdbShow>(`tv/${id}`)
        if (!show) continue
        const url = `/show?id=${id}`
        const w = watchedById.get(id)

        const nextAir = show.next_episode_to_air?.air_date
        if (listed.has(id) && nextAir) {
            const daysUntil = -daysAgo(nextAir)
            if (daysUntil >= 0 && daysUntil <= 3 && !wasSent('upcoming_episode', id, nextAir)) {
                const date = new Date(nextAir).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
                await notify('upcoming_episode', id, { title: 'Coming Soon', body: `${show.name} airs on ${date}`, url }, nextAir)
            }
        }
        if (!w) continue

        if (w.total_seasons != null && show.number_of_seasons > w.total_seasons) {
            const season = show.seasons.find((s) => s.season_number === show.number_of_seasons)
            const meta = String(show.number_of_seasons)
            if (season?.air_date && new Date(season.air_date).getTime() <= now && season.episode_count > 0 && !wasSent('new_season', id, meta)) {
                await notify('new_season', id, { title: 'New Season Available', body: `${show.name ?? w.name} — Season ${meta} just dropped!`, url }, meta)
            }
        }

        const seasons = w.watched_seasons ?? []
        const counts = w.episode_counts ?? []
        for (let i = 0; i < seasons.length; i++) {
            const seasonNum = seasons[i], stored = counts[i]
            const seasonMeta = show.seasons.find((s) => s.season_number === seasonNum)
            if (!stored || !seasonMeta) continue
            const lastEp = show.last_episode_to_air
            const aired = lastEp?.season_number === seasonNum ? lastEp.episode_number : seasonMeta.episode_count
            const meta = `${seasonNum}:${aired}`
            if (aired <= stored || wasSent('new_episodes', id, meta)) continue
            const n = aired - stored
            await notify('new_episodes', id, {
                title: 'New Episodes Available', body: `${show.name ?? w.name} — Season ${seasonNum} has ${n} new episode${n === 1 ? '' : 's'}!`, url,
            }, meta)
        }

        if ((show.status === 'Ended' || show.status === 'Canceled') && show.status !== w.show_status && !wasSent('show_ended', id)) {
            const cancelled = show.status === 'Canceled'
            await notify('show_ended', id, {
                title: cancelled ? 'Show Cancelled' : 'Show Ended',
                body: `${show.name ?? w.name} has ${cancelled ? 'been cancelled' : 'ended'}.`,
                url,
            })
        }
    }

    if (slot === 0) {
        const stale = media.filter((m) => daysAgo(m.added_at) > 30 && !watchedById.has(m.tmdb_id) && !wasSent('watchlist_reminder', m.tmdb_id))
        if (stale.length === 1) {
            const { tmdb_id, type } = stale[0]
            const data = await tmdb<{ title?: string; name?: string }>(`${type === 'movie' ? 'movie' : 'tv'}/${tmdb_id}`)
            const payload = { title: 'Still on your list…', body: `${data?.title ?? data?.name ?? `#${tmdb_id}`} has been waiting over a month.`, url: `/${type}?id=${tmdb_id}` }
            await notify('watchlist_reminder', tmdb_id, payload)
        } else if (stale.length > 1) {
            const payload = { title: 'Your watchlist is waiting', body: `${stale.length} titles have been on your list for over a month.`, url: '/' }
            await notify('watchlist_reminder', stale[0].tmdb_id, payload)
            for (const { tmdb_id } of stale.slice(1)) {
                await db.query('INSERT INTO NotificationLog (type, tmdb_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', ['watchlist_reminder', tmdb_id])
            }
        }

        const { data: recent } = await db.query(`SELECT 1 FROM NotificationLog WHERE type = 'inactivity' AND tmdb_id IS NULL AND sent_at > ${ago('14 days')}`)
        const lastAdded = watched.reduce<string | null>((max, w) => (!max || w.added_at > max ? w.added_at : max), null)
        if (!recent?.length && lastAdded && daysAgo(lastAdded) >= 14) {
            await notify('inactivity', null, { title: 'Long time no watch', body: 'You haven\'t logged anything in 14 days. Jump back in!', url: '/' })
        }
    }

    console.log(`[notifications] slot ${slot}: ${fetches} TMDB fetches, ${sent} notification(s) sent`)
    return sent
}
