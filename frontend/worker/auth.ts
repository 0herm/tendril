import type { RegistrationResponseJSON, AuthenticationResponseJSON } from '@simplewebauthn/server'
import { ago, first, NOW, type Db } from './db'

const webauthn = () => import('@simplewebauthn/server')

type AuthEnv = { RP_ID: string; ORIGIN: string }

export const SESSION_DAYS = 30
const DAY = 86_400_000

export const sessionExpiry = (now = Date.now()) => now + SESSION_DAYS * DAY

export const needsRenewal = (expires: number, now = Date.now()) => expires - now < (SESSION_DAYS - 1) * DAY

async function saveChallenge(db: Db, challenge: string) {
    await db.query(`DELETE FROM Challenges WHERE created_at < ${ago('5 minutes')}`)
    await db.query('INSERT INTO Challenges (challenge) VALUES ($1)', [challenge])
}

async function consumeChallenge(db: Db, challenge: string) {
    const { data } = await db.query(`DELETE FROM Challenges WHERE challenge = $1 AND created_at > ${ago('5 minutes')} RETURNING challenge`, [challenge])
    return (data?.length ?? 0) > 0
}

export async function hasCredentials(db: Db) {
    const { data, error } = await db.query('SELECT 1 FROM Credentials LIMIT 1')
    if (error) throw new Error(error)
    return (data?.length ?? 0) > 0
}

export async function createSession(db: Db, userId: number) {
    const token = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('')
    const expiresAt = sessionExpiry()
    await db.query('INSERT INTO Sessions (token, user_id, expires_at) VALUES ($1, $2, $3)', [token, userId, new Date(expiresAt).toISOString()])
    return `${token}.${expiresAt}`
}

export async function sessionUserId(db: Db, token: string) {
    const { data } = await db.query<{ user_id: number }>(`SELECT user_id FROM Sessions WHERE token = $1 AND expires_at > ${NOW}`, [token])
    return data?.[0]?.user_id ?? null
}

export async function renewSession(db: Db, token: string) {
    const expiresAt = sessionExpiry()
    await db.query('UPDATE Sessions SET expires_at = $1 WHERE token = $2', [new Date(expiresAt).toISOString(), token])
    return `${token}.${expiresAt}`
}

export async function deleteSession(db: Db, token: string) {
    await db.query(`DELETE FROM Sessions WHERE token = $1 OR expires_at < ${NOW}`, [token])
}

export async function registrationOptions(db: Db, env: AuthEnv) {
    if (await hasCredentials(db)) throw new Error('A passkey already exists')
    const options = await (
        await webauthn()
    ).generateRegistrationOptions({
        rpName: 'Tendril',
        rpID: env.RP_ID,
        userName: 'tendril-user',
        userDisplayName: 'Tendril',
        attestationType: 'none',
        authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
    })
    await saveChallenge(db, options.challenge)
    return options
}

export async function verifyRegistration(db: Db, env: AuthEnv, response: RegistrationResponseJSON): Promise<number> {
    if (await hasCredentials(db)) throw new Error('A passkey already exists')

    const verification = await (
        await webauthn()
    ).verifyRegistrationResponse({
        response,
        expectedChallenge: (challenge) => consumeChallenge(db, challenge),
        expectedOrigin: env.ORIGIN,
        expectedRPID: env.RP_ID,
    })
    if (!verification.verified || !verification.registrationInfo) throw new Error('Verification failed')

    const { credential, credentialDeviceType, credentialBackedUp } = verification.registrationInfo
    const { data: user } = first(await db.query<{ id: number }>('SELECT id FROM Users LIMIT 1'))
    const userId = user?.id ?? first(await db.query<{ id: number }>('INSERT INTO Users DEFAULT VALUES RETURNING id')).data!.id

    const { error } = await db.query(
        `INSERT INTO Credentials (id, user_id, public_key, counter, device_type, backed_up, transports)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO UPDATE SET counter = excluded.counter`,
        [credential.id, userId, credential.publicKey, credential.counter, credentialDeviceType, credentialBackedUp, credential.transports ?? []],
    )
    if (error) throw new Error(error)
    return userId
}

export async function authenticationOptions(db: Db, env: AuthEnv) {
    const { data: creds } = await db.query<{ id: string; transports: string[] | null }>('SELECT id, transports FROM Credentials')
    const options = await (
        await webauthn()
    ).generateAuthenticationOptions({
        rpID: env.RP_ID,
        userVerification: 'preferred',
        allowCredentials: (creds ?? []).map((c) => ({ id: c.id, transports: c.transports ?? [] })),
    })
    await saveChallenge(db, options.challenge)
    return options
}

export async function verifyAuthentication(db: Db, env: AuthEnv, response: AuthenticationResponseJSON): Promise<number> {
    const { data: credential } = first(
        await db.query<{
            id: string
            user_id: number
            public_key: Uint8Array
            counter: string
            transports: string[] | null
        }>('SELECT id, user_id, public_key, counter, transports FROM Credentials WHERE id = $1', [response.id]),
    )
    if (!credential) throw new Error('Credential not found')

    const verification = await (
        await webauthn()
    ).verifyAuthenticationResponse({
        response,
        expectedChallenge: (challenge) => consumeChallenge(db, challenge),
        expectedOrigin: env.ORIGIN,
        expectedRPID: env.RP_ID,
        credential: {
            id: credential.id,
            publicKey: new Uint8Array(credential.public_key),
            counter: Number(credential.counter),
            transports: credential.transports ?? [],
        },
    })
    if (!verification.verified) throw new Error('Verification failed')

    await db.query('UPDATE Credentials SET counter = $1 WHERE id = $2', [verification.authenticationInfo.newCounter, credential.id])
    return credential.user_id
}
