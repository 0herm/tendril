import { first, type Db, type DbParam } from './db'

export type Ctx = { db: Db; userId: number; vapidPublicKey: string }

const USER_FIELDS = ['region', 'language', 'original_title', 'include_adult', 'timezone', 'subscription', 'streaming_providers'] as const

type UserUpdate = Partial<Pick<UserProps, 'region' | 'language' | 'original_title' | 'include_adult' | 'timezone' | 'subscription'> & { streaming_providers: number[] }>

async function getWatchedById({ db }: Ctx, tmdbId: number) {
    return first(await db.query<WatchedProps>('SELECT * FROM Watched WHERE tmdb_id = $1', [tmdbId]))
}

export const rpc = {
    getUserSettings: async ({ db, userId }: Ctx) =>
        first(await db.query<UserSettingsProps>(
            'SELECT region, language, original_title, include_adult, timezone, streaming_providers FROM Users WHERE id = $1', [userId]
        )),

    getVapidPublicKey: async ({ vapidPublicKey }: Ctx) => vapidPublicKey,

    updateUser: async ({ db, userId }: Ctx, updates: UserUpdate) => {
        const keys = USER_FIELDS.filter((k) => updates[k] !== undefined)
        if (keys.length === 0) return { data: null, error: null }
        const sets = keys.map((k, i) => `${k} = $${i + 1}`)
        const values = keys.map((k) => updates[k] as DbParam)
        return first(await db.query<UserProps>(
            `UPDATE Users SET ${sets.join(', ')} WHERE id = $${keys.length + 1} RETURNING id, region, language, original_title, include_adult, timezone`,
            [...values, userId]
        ))
    },

    getNotifications: ({ db }: Ctx) => db.query<NotificationEntry>(
        'SELECT id, type, tmdb_id, notif_title, notif_body, notif_url, sent_at FROM NotificationLog WHERE notif_title IS NOT NULL ORDER BY sent_at DESC LIMIT 30'
    ),

    getDefaultListState: async ({ db }: Ctx) => {
        const { data } = await db.query<{ list_id: number; name: string; tmdb_id: number | null; type: MediaType }>(
            'SELECT l.id AS list_id, l.name, m.tmdb_id, m.type FROM (SELECT id, name FROM Lists ORDER BY created_at ASC LIMIT 1) l ' +
            'LEFT JOIN Media m ON m.list_id = l.id ORDER BY m.added_at DESC'
        )
        const items = (data ?? []).flatMap(({ tmdb_id, type }) => tmdb_id ? [{ tmdb_id, type }] : [])
        return { listId: data?.[0]?.list_id as number | undefined, listName: data?.[0]?.name ?? '', items, listedIds: items.map((i) => i.tmdb_id) }
    },

    addMedia: async ({ db }: Ctx, tmdbId: number, type: MediaType, listId: number) =>
        first(await db.query<MediaProps>('INSERT INTO Media (tmdb_id, type, list_id) VALUES ($1, $2, $3) RETURNING *', [tmdbId, type, listId])),

    removeMedia: async ({ db }: Ctx, tmdbId: number, listId: number) =>
        first(await db.query<MediaProps>('DELETE FROM Media WHERE tmdb_id = $1 AND list_id = $2 RETURNING *', [tmdbId, listId])),

    addWatched: async (
        { db }: Ctx, tmdbId: number, type: MediaType, name: string,
        totalSeasons?: number, showStatus?: string, watchedSeasons?: number[], episodeCounts?: number[]
    ) => {
        const isShow = type === 'show'
        return first(await db.query<WatchedProps>(
            'INSERT INTO Watched (tmdb_id, type, name, total_seasons, show_status, watched_seasons, episode_counts) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
            [tmdbId, type, name, isShow ? (totalSeasons ?? null) : null, isShow ? (showStatus ?? null) : null, watchedSeasons ?? null, episodeCounts ?? null]
        ))
    },

    removeWatched: async ({ db }: Ctx, tmdbId: number) =>
        first(await db.query<WatchedProps>('DELETE FROM Watched WHERE tmdb_id = $1 RETURNING *', [tmdbId])),

    getAllWatched: ({ db }: Ctx) => db.query<WatchedProps>('SELECT * FROM Watched ORDER BY added_at DESC'),

    getWatchedById,

    updateWatched: async ({ db }: Ctx, tmdbId: number, fields: {
        watchedSeasons?: number[]
        episodeCounts?: number[]
        showStatus?: string
        totalSeasons?: number
    }) => {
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
        return first(await ctx.db.query<WatchedProps>(
            'INSERT INTO Watched (tmdb_id, type, name, rating) VALUES ($1, $2, $3, $4) RETURNING *', [tmdbId, type, name, rating]
        ))
    },

    getUnratedWatched: ({ db }: Ctx) => db.query<WatchedProps>('SELECT * FROM Watched WHERE rating IS NULL ORDER BY added_at DESC'),

    getContinueWatching: ({ db }: Ctx) => db.query<WatchedProps>(`
        SELECT * FROM Watched
        WHERE NULLIF(json_array_length(watched_seasons), 0) < total_seasons
           OR (type = 'show' AND show_status = 'Returning Series' AND json_array_length(watched_seasons) > 0)
        ORDER BY added_at DESC
    `),
}

export type Rpc = typeof rpc
