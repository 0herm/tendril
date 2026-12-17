import { Hono, type Context } from 'hono'
import { deleteCookie, getSignedCookie, setSignedCookie } from 'hono/cookie'
import { db, type Db } from './db'
import { rpc, type Ctx, type Rpc } from './rpc'
import * as auth from './auth'
import { runChecks } from './notifications'

type Bindings = {
    DB: D1Database
    TMDB_ACCESS_TOKEN: string
    SESSION_SECRET: string
    VAPID_PUBLIC_KEY: string
    VAPID_PRIVATE_KEY: string
    ORIGIN: string
    RP_ID: string
}
type Env = { Bindings: Bindings; Variables: { db: Db } }
type C = Context<Env>

const app = new Hono<Env>().basePath('/api')

app.use(async (c, next) => {
    c.set('db', db(c.env.DB))
    await next()
})

async function readSession(c: C) {
    const value = await getSignedCookie(c, c.env.SESSION_SECRET, 'session')
    if (!value) return null
    const [token, expires] = value.split('.')
    return Number(expires) > Date.now() ? { token, expires: Number(expires) } : null
}

const sessionToken = async (c: C) => (await readSession(c))?.token ?? null

const setSessionCookie = (c: C, value: string) => setSignedCookie(c, 'session', value, c.env.SESSION_SECRET, {
    httpOnly: true,
    secure: c.env.ORIGIN.startsWith('https://'),
    sameSite: 'Lax',
    path: '/',
    maxAge: auth.SESSION_DAYS * 86_400,
})

async function startSession(c: C, userId: number) {
    await setSessionCookie(c, await auth.createSession(c.get('db'), userId))
    return c.json({ success: true })
}

const fail = (c: C, err: unknown) => c.json({ success: false, error: err instanceof Error ? err.message : String(err) })

app.get('/auth', async (c) => c.json({ registered: await auth.hasCredentials(c.get('db')) }))

app.post('/auth/register/options', async (c) => {
    try {
        return c.json(await auth.registrationOptions(c.get('db'), c.env))
    } catch (err) {
        return c.json({ success: false, error: err instanceof Error ? err.message : String(err) }, 403)
    }
})

app.post('/auth/register', async (c) => {
    try {
        return await startSession(c, await auth.verifyRegistration(c.get('db'), c.env, await c.req.json()))
    } catch (err) {
        return fail(c, err)
    }
})

app.post('/auth/login/options', async (c) => c.json(await auth.authenticationOptions(c.get('db'), c.env)))

app.post('/auth/login', async (c) => {
    try {
        return await startSession(c, await auth.verifyAuthentication(c.get('db'), c.env, await c.req.json()))
    } catch (err) {
        return fail(c, err)
    }
})

app.post('/auth/logout', async (c) => {
    const token = await sessionToken(c)
    if (token) await auth.deleteSession(c.get('db'), token)
    deleteCookie(c, 'session', { path: '/' })
    return c.json({ success: true })
})

const tmdbTtl = (path: string) =>
    /^3\/(configuration|genre|watch\/providers)/.test(path) ? 86_400
        : path.startsWith('3/search') ? 300
            : /^3\/(movie|tv|collection)\/\d+/.test(path) ? 21_600
                : 1_800

app.get('/tmdb/*', async (c) => {
    if (!await sessionToken(c)) return c.json({ data: null, error: 'Unauthorized' }, 401)
    const url = new URL(c.req.url)
    const path = url.pathname.slice('/api/tmdb/'.length)
    if (!path.startsWith('3/')) return c.notFound()
    const res = await fetch(`https://api.themoviedb.org/${path}${url.search}`, {
        headers: { Authorization: `Bearer ${c.env.TMDB_ACCESS_TOKEN}` },
    })
    return new Response(res.body, {
        status: res.status === 401 ? 502 : res.status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': res.ok ? `private, max-age=${tmdbTtl(path)}` : 'no-store' },
    })
})

async function requireUser(c: C) {
    const session = await readSession(c)
    if (!session) return null
    const userId = await auth.sessionUserId(c.get('db'), session.token)
    if (userId && auth.needsRenewal(session.expires)) await setSessionCookie(c, await auth.renewSession(c.get('db'), session.token))
    return userId
}

app.post('/rpc/:name', async (c) => {
    const userId = await requireUser(c)
    if (!userId) return c.json({ data: null, error: 'Unauthorized' }, 401)
    const name = c.req.param('name')
    if (!Object.hasOwn(rpc, name)) return c.notFound()
    const args = await c.req.json()
    if (!Array.isArray(args)) return c.json({ data: null, error: 'Bad request' }, 400)
    const fn = rpc[name as keyof Rpc] as (ctx: Ctx, ...args: unknown[]) => Promise<unknown>
    return c.json(await fn({ db: c.get('db'), userId, vapidPublicKey: c.env.VAPID_PUBLIC_KEY }, ...args))
})

app.get('/export', async (c) => {
    if (!await requireUser(c)) return c.text('Unauthorized', 401)
    const { data, error } = await c.get('db').query<WatchedProps>('SELECT * FROM Watched ORDER BY added_at DESC')
    if (error) return c.text('Failed to fetch watch history', 500)

    const lines = (data ?? []).map((r) => [
        `"${(r.name ?? '').replace(/"/g, '""')}"`,
        r.type ?? '',
        r.added_at ? new Date(r.added_at).toISOString().slice(0, 10) : '',
        (r.watched_seasons ?? []).join(';'),
        (r.episode_counts ?? []).join(';'),
    ].join(','))
    const date = new Date().toISOString().slice(0, 10)
    return c.body(['Name,Type,Added At,Watched Seasons,Episodes Per Season', ...lines].join('\n'), 200, {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="tendril-watched-${date}.csv"`,
    })
})

export default {
    fetch: app.fetch,
    async scheduled(controller: ScheduledController, env: Bindings) {
        await runChecks(db(env.DB), env, controller.scheduledTime)
    },
} satisfies ExportedHandler<Bindings>
