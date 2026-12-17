import { expect, test } from 'bun:test'
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto'
import { b64url, encrypt, vapidHeader } from './push'

test('payload decrypts per RFC 8291', async () => {
    const ua = createECDH('prime256v1')
    ua.generateKeys()
    const auth = randomBytes(16)
    const body = Buffer.from(await encrypt({ endpoint: 'https://push.example/x', keys: { p256dh: b64url.encode(ua.getPublicKey()), auth: b64url.encode(auth) } }, '{"title":"hi"}'))

    const salt = body.subarray(0, 16)
    const asPublic = body.subarray(21, 21 + body[20])
    const secret = ua.computeSecret(asPublic)
    const ikm = Buffer.from(hkdfSync('sha256', secret, auth, Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPublic]), 32))
    const cek = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16))
    const nonce = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12))
    const ciphertext = body.subarray(21 + body[20])
    const decipher = createDecipheriv('aes-128-gcm', cek, nonce)
    decipher.setAuthTag(ciphertext.subarray(-16))
    const plain = Buffer.concat([decipher.update(ciphertext.subarray(0, -16)), decipher.final()])

    expect(body.readUInt32BE(16)).toBe(4096)
    expect(plain.toString()).toBe('{"title":"hi"}\x02')
})

test('vapid JWT verifies with the public key', async () => {
    const keys = createECDH('prime256v1')
    keys.generateKeys()
    const publicKey = b64url.encode(keys.getPublicKey())
    const header = await vapidHeader('https://fcm.googleapis.com/fcm/send/abc', { publicKey, privateKey: b64url.encode(keys.getPrivateKey()), subject: 'mailto:a@b.c' })

    const [, jwt, k] = header.match(/^vapid t=([^,]+), k=(.+)$/)!
    const [h, p, s] = jwt.split('.')
    const pub = keys.getPublicKey()
    const key = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64url.encode(pub.subarray(1, 33)), y: b64url.encode(pub.subarray(33)) }, format: 'jwk' })

    expect(k).toBe(publicKey)
    expect(JSON.parse(Buffer.from(p, 'base64url').toString()).aud).toBe('https://fcm.googleapis.com')
    expect(verify('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url'))).toBe(true)
})
