import { NOW } from './db'
import { rpc, WATCHED, WATCHLIST_ID, type Ctx } from './rpc'

type Kind = 'movie' | 'show'
type WatchedOut = {
    tmdb_id: number
    type: Kind
    name: string
    added_at: string | null
    rating: number | null
    watched_seasons: number[]
    episode_counts: number[]
    total_seasons: number | null
    show_status: string | null
    episodes: Record<string, number[]> | null
}
type ListOut = { name: string; watchlist: boolean; items: { tmdb_id: number; type: Kind; added_at: string | null }[] }
type Settings = Partial<{
    region: string
    language: string
    timezone: string
    original_title: boolean
    include_adult: boolean
    streaming_providers: number[]
}>
type Follow = { id: number; name: string }
type Backup = { app: 'tendril'; version: 1; exported_at: string; settings: Settings; watched: WatchedOut[]; lists: ListOut[]; follows: Follow[] }

export async function exportData({ db, userId }: Ctx): Promise<Backup> {
    const [settings, watched, lists, follows] = await Promise.all([
        db.query<Settings>('SELECT region, language, original_title, include_adult, timezone, streaming_providers FROM Users WHERE id = $1', [userId]),
        db.query<WatchedProps>(`${WATCHED} ORDER BY w.added_at DESC`),
        db.query<{ id: number; name: string; tmdb_id: number | null; type: Kind | null; added_at: string | null }>(
            'SELECT l.id, l.name, m.tmdb_id, m.type, m.added_at FROM Lists l LEFT JOIN Media m ON m.list_id = l.id ORDER BY l.created_at, l.id, m.added_at',
        ),
        db.query<Follow>('SELECT id, name FROM FollowedCollections ORDER BY added_at'),
    ])
    const byList = new Map<number, ListOut>()
    for (const r of lists.data ?? []) {
        if (!byList.has(r.id)) byList.set(r.id, { name: r.name, watchlist: byList.size === 0, items: [] })
        if (r.tmdb_id && r.type) byList.get(r.id)!.items.push({ tmdb_id: r.tmdb_id, type: r.type, added_at: r.added_at })
    }
    return {
        app: 'tendril',
        version: 1,
        exported_at: new Date().toISOString(),
        settings: settings.data?.[0] ?? {},
        watched: (watched.data ?? []).map((w) => ({
            tmdb_id: w.tmdb_id,
            type: w.type,
            name: w.name,
            added_at: w.added_at ?? null,
            rating: w.rating ?? null,
            watched_seasons: w.watched_seasons ?? [],
            episode_counts: w.episode_counts ?? [],
            total_seasons: w.total_seasons ?? null,
            show_status: w.show_status ?? null,
            episodes: w.episodes ?? null,
        })),
        lists: [...byList.values()],
        follows: follows.data ?? [],
    }
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x)
const id = (x: unknown) => (Number.isInteger(x) && (x as number) > 0 && (x as number) < 1e9 ? (x as number) : null)
const ints = (x: unknown, min = 0) => (Array.isArray(x) ? (x.filter((n) => Number.isInteger(n) && n >= min && n < 1e5) as number[]) : [])
const kind = (x: unknown): Kind | null => (x === 'movie' || x === 'show' ? x : null)
const text = (x: unknown, max: number) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, max) : null)
const date = (x: unknown) => (typeof x === 'string' && !Number.isNaN(Date.parse(x)) ? new Date(x).toISOString() : null)

function watchedItem(x: unknown): WatchedOut | null {
    if (!isObj(x)) return null
    const tmdb_id = id(x.tmdb_id),
        type = kind(x.type),
        name = text(x.name, 300)
    if (!tmdb_id || !type || !name) return null
    let episodes: Record<string, number[]> | null = null
    if (isObj(x.episodes)) {
        episodes = {}
        for (const [s, eps] of Object.entries(x.episodes)) if (/^\d{1,4}$/.test(s) && ints(eps, 1).length) episodes[s] = ints(eps, 1)
    }
    const rating = Number.isInteger(x.rating) && (x.rating as number) >= 1 && (x.rating as number) <= 5 ? (x.rating as number) : null
    return {
        tmdb_id,
        type,
        name,
        rating,
        added_at: date(x.added_at),
        watched_seasons: ints(x.watched_seasons),
        episode_counts: ints(x.episode_counts),
        total_seasons: Number.isInteger(x.total_seasons) ? (x.total_seasons as number) : null,
        show_status: text(x.show_status, 50),
        episodes,
    }
}

function listItem(x: unknown): ListOut | null {
    if (!isObj(x)) return null
    const watchlist = x.watchlist === true,
        name = text(x.name, 80)
    if (!name && !watchlist) return null
    const items = (Array.isArray(x.items) ? x.items : []).slice(0, 5000).flatMap((i) => {
        if (!isObj(i)) return []
        const tmdb_id = id(i.tmdb_id),
            type = kind(i.type)
        return tmdb_id && type ? [{ tmdb_id, type, added_at: date(i.added_at) }] : []
    })
    return { name: name ?? 'Watchlist', watchlist, items }
}

function settingsOf(x: unknown): Settings {
    if (!isObj(x)) return {}
    const s: Settings = {}
    if (typeof x.region === 'string' && /^[A-Z]{2}$/.test(x.region)) s.region = x.region
    if (typeof x.language === 'string' && /^[a-z]{2,3}(-[A-Z]{2})?$/.test(x.language)) s.language = x.language
    if (typeof x.timezone === 'string' && /^[A-Za-z0-9_+\-/]{1,64}$/.test(x.timezone)) s.timezone = x.timezone
    if (typeof x.original_title === 'boolean') s.original_title = x.original_title
    if (typeof x.include_adult === 'boolean') s.include_adult = x.include_adult
    if (Array.isArray(x.streaming_providers)) s.streaming_providers = ints(x.streaming_providers, 1).slice(0, 200)
    return s
}

export function parseBackup(raw: unknown): { data: Omit<Backup, 'exported_at'> } | { error: string } {
    if (!isObj(raw) || raw.app !== 'tendril') return { error: 'That file isn’t a Tendril backup.' }
    if (raw.version !== 1) return { error: 'That backup is from a newer version of Tendril.' }
    const seen = new Set<number>()
    const watched = (Array.isArray(raw.watched) ? raw.watched : [])
        .slice(0, 50_000)
        .map(watchedItem)
        .filter((w) => w !== null && !seen.has(w.tmdb_id) && !!seen.add(w.tmdb_id)) as WatchedOut[]
    const lists = (Array.isArray(raw.lists) ? raw.lists : [])
        .slice(0, 500)
        .map(listItem)
        .filter((l) => l !== null)
    const follows = (Array.isArray(raw.follows) ? raw.follows : []).slice(0, 1000).flatMap((f): Follow[] => {
        const fid = isObj(f) ? id(f.id) : null,
            name = isObj(f) ? text(f.name, 200) : null
        return fid && name ? [{ id: fid, name }] : []
    })
    return { data: { app: 'tendril', version: 1, settings: settingsOf(raw.settings), watched, lists, follows } }
}

export async function importData(ctx: Ctx, backup: Omit<Backup, 'exported_at'>) {
    const { db } = ctx
    const run = async (sql: string, json: unknown) => {
        const { error } = await db.query(sql, [JSON.stringify(json)])
        if (error) throw new Error(error)
    }
    const w = backup.watched
    if (w.length) {
        const ids = "SELECT json_extract(value, '$.tmdb_id') FROM json_each($1)"
        await run(`DELETE FROM EpisodeTicks WHERE tmdb_id IN (${ids})`, w)
        await run(`DELETE FROM Watched WHERE tmdb_id IN (${ids})`, w)
        await run(
            `
            INSERT INTO Watched (tmdb_id, type, name, added_at, rating, watched_seasons, episode_counts, total_seasons, show_status)
            SELECT json_extract(value, '$.tmdb_id'), json_extract(value, '$.type'), json_extract(value, '$.name'),
                   COALESCE(json_extract(value, '$.added_at'), ${NOW}), json_extract(value, '$.rating'),
                   json_extract(value, '$.watched_seasons'), json_extract(value, '$.episode_counts'),
                   json_extract(value, '$.total_seasons'), json_extract(value, '$.show_status')
            FROM json_each($1)`,
            w,
        )
        await run(
            `
            INSERT INTO EpisodeTicks (tmdb_id, episodes)
            SELECT json_extract(value, '$.tmdb_id'), json_extract(value, '$.episodes') FROM json_each($1)
            WHERE json_type(value, '$.episodes') = 'object'`,
            w,
        )
    }
    const lists = backup.lists
    if (lists.length) {
        await run(
            `
            INSERT INTO Lists (name)
            SELECT DISTINCT json_extract(value, '$.name') FROM json_each($1)
            WHERE json_extract(value, '$.watchlist') = 0
              AND json_extract(value, '$.name') NOT IN (SELECT name FROM Lists WHERE id <> (${WATCHLIST_ID}))`,
            lists,
        )
        await run(
            `
            WITH src AS (
                SELECT CASE WHEN json_extract(l.value, '$.watchlist') = 1 THEN (${WATCHLIST_ID})
                            ELSE (SELECT id FROM Lists WHERE name = json_extract(l.value, '$.name') AND id <> (${WATCHLIST_ID}) ORDER BY id LIMIT 1) END AS list_id,
                       json_extract(i.value, '$.tmdb_id') AS tmdb_id, json_extract(i.value, '$.type') AS type,
                       COALESCE(json_extract(i.value, '$.added_at'), ${NOW}) AS added_at
                FROM json_each($1) l, json_each(l.value, '$.items') i
            )
            INSERT INTO Media (tmdb_id, type, list_id, added_at)
            SELECT tmdb_id, MIN(type), list_id, MIN(added_at) FROM src s
            WHERE list_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM Media m WHERE m.tmdb_id = s.tmdb_id AND m.list_id = s.list_id)
            GROUP BY tmdb_id, list_id`,
            lists,
        )
    }
    if (backup.follows.length) {
        await run(
            `INSERT OR IGNORE INTO FollowedCollections (id, name)
            SELECT json_extract(value, '$.id'), json_extract(value, '$.name') FROM json_each($1)`,
            backup.follows,
        )
    }
    if (Object.keys(backup.settings).length) await rpc.updateUser(ctx, backup.settings)
    return { titles: w.length, lists: lists.length, listItems: lists.reduce((n, l) => n + l.items.length, 0) }
}
