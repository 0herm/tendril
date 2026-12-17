import { expect, test } from 'bun:test'
import { SESSION_DAYS, needsRenewal, sessionExpiry } from './auth'

const DAY = 86_400_000

test('sessions renew at most once a day and last 30 days from last use', () => {
    const now = Date.UTC(2026, 0, 1)
    expect(sessionExpiry(now)).toBe(now + SESSION_DAYS * DAY)
    expect(needsRenewal(sessionExpiry(now), now)).toBe(false)
    expect(needsRenewal(sessionExpiry(now), now + DAY / 2)).toBe(false)
    expect(needsRenewal(sessionExpiry(now), now + DAY + 1)).toBe(true)
    expect(needsRenewal(now + 2 * DAY, now)).toBe(true)
})
