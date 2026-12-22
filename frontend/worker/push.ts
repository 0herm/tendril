export type PushSubscriptionJSON = { endpoint: string; keys: { p256dh: string; auth: string } }

export type VapidKeys = { publicKey: string; privateKey: string; subject: string }

const enc = new TextEncoder()

export const b64url = {
    encode: (bytes: Uint8Array) =>
        btoa(String.fromCharCode(...bytes))
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, ''),
    decode: (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)),
}

function concat(...parts: Uint8Array[]) {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
    let offset = 0
    for (const p of parts) {
        out.set(p, offset)
        offset += p.length
    }
    return out
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
    const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8))
}

export async function vapidHeader(endpoint: string, vapid: VapidKeys) {
    const pub = b64url.decode(vapid.publicKey)
    const key = await crypto.subtle.importKey(
        'jwk',
        {
            kty: 'EC',
            crv: 'P-256',
            d: vapid.privateKey,
            x: b64url.encode(pub.slice(1, 33)),
            y: b64url.encode(pub.slice(33, 65)),
        },
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['sign'],
    )

    const json = (o: object) => b64url.encode(enc.encode(JSON.stringify(o)))
    const unsigned = `${json({ typ: 'JWT', alg: 'ES256' })}.${json({
        aud: new URL(endpoint).origin,
        exp: Math.floor(Date.now() / 1000) + 12 * 3600,
        sub: vapid.subject,
    })}`
    const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(unsigned)))
    return `vapid t=${unsigned}.${b64url.encode(signature)}, k=${vapid.publicKey}`
}

export async function encrypt(sub: PushSubscriptionJSON, payload: string) {
    const uaPublic = b64url.decode(sub.keys.p256dh)
    const authSecret = b64url.decode(sub.keys.auth)
    const local = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair
    const asPublic = new Uint8Array((await crypto.subtle.exportKey('raw', local.publicKey)) as ArrayBuffer)
    const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, [])
    const ecdh = { name: 'ECDH', public: uaKey }
    const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits(ecdh, local.privateKey, 256))

    const ikm = await hkdf(authSecret, ecdhSecret, concat(enc.encode('WebPush: info\0'), uaPublic, asPublic), 32)
    const salt = crypto.getRandomValues(new Uint8Array(16))
    const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16)
    const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12)

    const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt'])
    const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, concat(enc.encode(payload), new Uint8Array([2]))))

    const header = new Uint8Array(21)
    header.set(salt)
    new DataView(header.buffer).setUint32(16, 4096)
    header[20] = asPublic.length
    return concat(header, asPublic, ciphertext)
}

export async function sendPush(sub: PushSubscriptionJSON, payload: string, vapid: VapidKeys) {
    const res = await fetch(sub.endpoint, {
        method: 'POST',
        headers: {
            Authorization: await vapidHeader(sub.endpoint, vapid),
            'Content-Encoding': 'aes128gcm',
            'Content-Type': 'application/octet-stream',
            TTL: '86400',
        },
        body: await encrypt(sub, payload),
    })
    if (!res.ok) throw new Error(`Push failed: ${res.status} ${await res.text()}`)
}
