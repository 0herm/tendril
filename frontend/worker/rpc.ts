import { first, type Db, type DbParam } from './db'

const NOTIFY_KINDS = ['episodes', 'movies', 'collections'] as const
export type NotifyKind = (typeof NOTIFY_KINDS)[number]

export type Ctx = { db: Db; userId: number; vapidPublicKey: string }

const USER_FIELDS = ['region', 'language', 'original_title', 'include_adult', 'timezone', 'subscription', 'streaming_providers'] as const

type UserUpdate = Partial<Pick<UserProps, 'region' | 'language' | 'original_title' | 'include_adult' | 'timezone' | 'subscription'> & { streaming_providers: number[] }>

export const WATCHLIST_ID = 'SELECT id FROM Lists ORDER BY created_at ASC, id ASC LIMIT 1'

export const WATCHED = 'SELECT w.*, e.episodes FROM Watched w LEFT JOIN EpisodeTicks e ON e.tmdb_id = w.tmdb_id'

const listName = (name: unknown) => (typeof name === 'string' ? name.trim().slice(0, 80) : '')

async function getWatchedById({ db }: Ctx, tmdbId: number) {
    return first(await db.query<WatchedProps>(`${WATCHED} WHERE w.tmdb_id = $1`, [tmdbId]))
}

export const rpc = {
    getUserSettings: async ({ db, userId }: Ctx) =>
        first(await db.query<UserSettingsProps>('SELECT region, language, original_title, include_adult, timezone, streaming_providers FROM Users WHERE id = $1', [userId])),

    getVapidPublicKey: async ({ vapidPublicKey }: Ctx) => vapidPublicKey,

    updateUser: async ({ db, userId }: Ctx, updates: UserUpdate) => {
        const keys = USER_FIELDS.filter((k) => updates[k] !== undefined)
        if (keys.length === 0) return { data: null, error: null }
        const sets = keys.map((k, i) => `${k} = $${i + 1}`)
        const values = keys.map((k) => updates[k] as DbParam)
        return first(
            await db.query<UserProps>(
                `UPDATE Users SET ${sets.join(', ')} WHERE id = $${keys.length + 1} RETURNING id, region, language, original_title, include_adult, timezone`,
                [...values, userId],
            ),
        )
    },

    getNotifications: ({ db }: Ctx) =>
        db.query<NotificationEntry>(
            'SELECT id, type, tmdb_id, notif_title, notif_body, notif_url, sent_at FROM NotificationLog WHERE notif_title IS NOT NULL ORDER BY sent_at DESC LIMIT 30',
        ),

    getNotifyOff: async ({ db }: Ctx) => {
        const { data, error } = await db.query<{ kind: NotifyKind }>('SELECT kind FROM NotifyOff')
        return { data: data?.map((r) => r.kind) ?? null, error }
    },

    setNotify: async ({ db }: Ctx, kind: NotifyKind, on: boolean) => {
        if (!NOTIFY_KINDS.includes(kind)) return { data: null, error: 'Unknown kind' }
        const { error } = on ? await db.query('DELETE FROM NotifyOff WHERE kind = $1', [kind]) : await db.query('INSERT OR IGNORE INTO NotifyOff (kind) VALUES ($1)', [kind])
        return { data: error ? null : true, error }
    },

    getFollowed: ({ db }: Ctx) => db.query<{ id: number; name: string }>('SELECT id, name FROM FollowedCollections ORDER BY added_at DESC'),

    setFollow: async ({ db }: Ctx, id: number, name: string, on: boolean) => {
        if (!Number.isInteger(id) || id <= 0) return { data: null, error: 'Bad collection id' }
        const { error } = on
            ? await db.query('INSERT INTO FollowedCollections (id, name) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET name = excluded.name', [id, String(name).slice(0, 200)])
            : await db.query('DELETE FROM FollowedCollections WHERE id = $1', [id])
        return { data: error ? null : true, error }
    },

    getDefaultListState: async ({ db }: Ctx) => {
        const { data } = await db.query<{ list_id: number; name: string; tmdb_id: number | null; type: MediaType }>(
            'SELECT l.id AS list_id, l.name, m.tmdb_id, m.type FROM Lists l LEFT JOIN Media m ON m.list_id = l.id ' + `WHERE l.id = (${WATCHLIST_ID}) ORDER BY m.added_at DESC`,
        )
        const items = (data ?? []).flatMap(({ tmdb_id, type }) => (tmdb_id ? [{ tmdb_id, type }] : []))
        return { listId: data?.[0]?.list_id as number | undefined, listName: data?.[0]?.name ?? '', items, listedIds: items.map((i) => i.tmdb_id) }
    },

    getLists: async ({ db }: Ctx): Promise<ApiResult<UserList[]>> => {
        const { data, error } = await db.query<{ id: number; name: string; tmdb_id: number | null; type: MediaType | null }>(
            'SELECT l.id, l.name, m.tmdb_id, m.type FROM Lists l LEFT JOIN Media m ON m.list_id = l.id ' +
                `WHERE l.id <> (${WATCHLIST_ID}) ORDER BY l.created_at DESC, l.id DESC, m.added_at DESC`,
        )
        if (!data) return { data: null, error }
        const lists = new Map<number, UserList>()
        for (const r of data) {
            if (!lists.has(r.id)) lists.set(r.id, { id: r.id, name: r.name, items: [] })
            if (r.tmdb_id && r.type) lists.get(r.id)!.items.push({ tmdb_id: r.tmdb_id, type: r.type })
        }
        return { data: [...lists.values()], error: null }
    },

    createList: async ({ db }: Ctx, name: string) => {
        const clean = listName(name)
        if (!clean) return { data: null, error: 'A list needs a name' }
        return first(await db.query<{ id: number; name: string }>('INSERT INTO Lists (name) VALUES ($1) RETURNING id, name', [clean]))
    },

    renameList: async ({ db }: Ctx, listId: number, name: string) => {
        const clean = listName(name)
        if (!clean || !Number.isInteger(listId)) return { data: null, error: 'A list needs a name' }
        return first(await db.query<{ id: number; name: string }>(`UPDATE Lists SET name = $2 WHERE id = $1 AND id <> (${WATCHLIST_ID}) RETURNING id, name`, [listId, clean]))
    },

    deleteList: async ({ db }: Ctx, listId: number) => first(await db.query<{ id: number }>(`DELETE FROM Lists WHERE id = $1 AND id <> (${WATCHLIST_ID}) RETURNING id`, [listId])),

    addMedia: async ({ db }: Ctx, tmdbId: number, type: MediaType, listId: number) =>
        first(await db.query<MediaProps>('INSERT INTO Media (tmdb_id, type, list_id) VALUES ($1, $2, $3) RETURNING *', [tmdbId, type, listId])),

    removeMedia: async ({ db }: Ctx, tmdbId: number, listId: number) =>
        first(await db.query<MediaProps>('DELETE FROM Media WHERE tmdb_id = $1 AND list_id = $2 RETURNING *', [tmdbId, listId])),

    addWatched: async (
        { db }: Ctx,
        tmdbId: number,
        type: MediaType,
        name: string,
        totalSeasons?: number,
        showStatus?: string,
        watchedSeasons?: number[],
        episodeCounts?: number[],
    ) => {
        const isShow = type === 'show'
        return first(
            await db.query<WatchedProps>(
                'INSERT INTO Watched (tmdb_id, type, name, total_seasons, show_status, watched_seasons, episode_counts) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
                [tmdbId, type, name, isShow ? (totalSeasons ?? null) : null, isShow ? (showStatus ?? null) : null, watchedSeasons ?? null, episodeCounts ?? null],
            ),
        )
    },

    removeWatched: async ({ db }: Ctx, tmdbId: number) => {
        await db.query('DELETE FROM EpisodeTicks WHERE tmdb_id = $1', [tmdbId])
        return first(await db.query<WatchedProps>('DELETE FROM Watched WHERE tmdb_id = $1 RETURNING *', [tmdbId]))
    },

    setEpisodes: async (ctx: Ctx, tmdbId: number, name: string, totalSeasons: number, showStatus: string, episodes: Record<string, number[]>) => {
        const { db } = ctx
        if (!Number.isInteger(tmdbId) || typeof episodes !== 'object' || episodes === null) return { data: null, error: 'Bad request' }
        const clean: Record<string, number[]> = {}
        for (const [s, eps] of Object.entries(episodes)) {
            if (!/^\d+$/.test(s) || !Array.isArray(eps)) return { data: null, error: 'Bad request' }
            const list = [...new Set(eps.filter((e) => Number.isInteger(e) && e > 0))].sort((a, b) => a - b)
            if (list.length) clean[s] = list
        }
        const seasons = Object.keys(clean)
            .map(Number)
            .sort((a, b) => a - b)
        if (!seasons.length) {
            await db.query('DELETE FROM EpisodeTicks WHERE tmdb_id = $1', [tmdbId])
            await db.query('DELETE FROM Watched WHERE tmdb_id = $1', [tmdbId])
            return { data: null, error: null }
        }
        const counts = seasons.map((s) => clean[s].length)
        await db.query('INSERT INTO EpisodeTicks (tmdb_id, episodes) VALUES ($1, $2) ON CONFLICT (tmdb_id) DO UPDATE SET episodes = excluded.episodes', [
            tmdbId,
            JSON.stringify(clean),
        ])
        const updated = await db.query('UPDATE Watched SET watched_seasons = $2, episode_counts = $3, total_seasons = $4, show_status = $5 WHERE tmdb_id = $1 RETURNING id', [
            tmdbId,
            seasons,
            counts,
            totalSeasons,
            showStatus,
        ])
        const { error } =
            updated.error || updated.data?.length
                ? updated
                : await db.query("INSERT INTO Watched (tmdb_id, type, name, watched_seasons, episode_counts, total_seasons, show_status) VALUES ($1, 'show', $2, $3, $4, $5, $6)", [
                      tmdbId,
                      name,
                      seasons,
                      counts,
                      totalSeasons,
                      showStatus,
                  ])
        if (error) return { data: null, error }
        return getWatchedById(ctx, tmdbId)
    },

    getAllWatched: ({ db }: Ctx) => db.query<WatchedProps>(`${WATCHED} ORDER BY w.added_at DESC`),

    getWatchedById,

    updateWatched: async (
        { db }: Ctx,
        tmdbId: number,
        fields: {
            watchedSeasons?: number[]
            episodeCounts?: number[]
            showStatus?: string
            totalSeasons?: number
        },
    ) => {
        const sets: string[] = []
        const values: DbParam[] = [tmdbId]
        const set = (col: string, value: DbParam) => sets.push(`${col} = $${values.push(value)}`)

        if (fields.watchedSeasons !== undefined) set('watched_seasons', fields.watchedSeasons)
        if (fields.episodeCounts !== undefined) set('episode_counts', fields.episodeCounts)
        if (fields.showStatus !== undefined) set('show_status', fields.showStatus)
        if (fields.totalSeasons !== undefined) set('total_seasons', fields.totalSeasons)

        if (sets.length === 0) return { data: null, error: null }
        return first(await db.query<WatchedProps>(`UPDATE Watched SET ${sets.join(', ')} WHERE tmdb_id = $1 RETURNING *`, values))
    },

    setRating: async (ctx: Ctx, tmdbId: number, type: MediaType, name: string, rating: number | null) => {
        const { data: existing } = await getWatchedById(ctx, tmdbId)
        if (existing) {
            return first(await ctx.db.query<WatchedProps>('UPDATE Watched SET rating = $2 WHERE tmdb_id = $1 RETURNING *', [tmdbId, rating]))
        }
        return first(await ctx.db.query<WatchedProps>('INSERT INTO Watched (tmdb_id, type, name, rating) VALUES ($1, $2, $3, $4) RETURNING *', [tmdbId, type, name, rating]))
    },

    getContinueWatching: ({ db }: Ctx) =>
        db.query<WatchedProps>(`
        ${WATCHED}
        WHERE NULLIF(json_array_length(watched_seasons), 0) < total_seasons
           OR (type = 'show' AND show_status = 'Returning Series' AND json_array_length(watched_seasons) > 0)
        ORDER BY added_at DESC
    `),
}

export type Rpc = typeof rpc
