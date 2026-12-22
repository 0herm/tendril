export type DbParam = string | number | boolean | null | Uint8Array | number[] | string[]

type D1 = { prepare(sql: string): { bind(...values: unknown[]): { all(): Promise<{ results: Record<string, unknown>[] }> } } }

const JSON_COLUMNS = new Set(['watched_seasons', 'episode_counts', 'episodes', 'streaming_providers', 'transports'])
const BOOLEAN_COLUMNS = new Set(['original_title', 'include_adult', 'backed_up'])

export const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ', 'now')"
export const ago = (modifier: string) => `strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-${modifier}')`

function toD1(value: DbParam) {
    if (value instanceof Uint8Array) return value.slice().buffer
    if (Array.isArray(value)) return JSON.stringify(value)
    return value
}

function fromD1(row: Record<string, unknown>) {
    for (const [key, value] of Object.entries(row)) {
        if (JSON_COLUMNS.has(key) && typeof value === 'string') row[key] = JSON.parse(value)
        else if (BOOLEAN_COLUMNS.has(key) && typeof value === 'number') row[key] = value === 1
    }
    return row
}

export function db(d1: D1) {
    return {
        async query<T>(sql: string, params: DbParam[] = []): Promise<ApiResult<T[]>> {
            try {
                const { results } = await d1
                    .prepare(sql.replace(/\$(\d+)/g, '?$1'))
                    .bind(...params.map(toD1))
                    .all()
                return { data: results.map(fromD1) as T[], error: null }
            } catch (err) {
                const msg = err instanceof Error ? err.message : 'Unknown error!'
                console.error(msg)
                return { data: null, error: msg }
            }
        },
    }
}

export type Db = ReturnType<typeof db>

export const first = <T>({ data, error }: ApiResult<T[]>): ApiResult<T | null> => ({ data: data?.[0] ?? null, error })
