'use client'

import { useState, useEffect } from 'react'
import { getVapidPublicKey, updateUser } from '@/utils/queries'

const toUint8 = (s: string) =>
    Uint8Array.from(
        atob(
            s
                .replace(/-/g, '+')
                .replace(/_/g, '/')
                .padEnd(Math.ceil(s.length / 4) * 4, '='),
        ),
        (c) => c.charCodeAt(0),
    )

export function PushNotificationManager() {
    const [isSupported, setIsSupported] = useState(false)
    const [ready, setReady] = useState(false)
    const [subscription, setSubscription] = useState<PushSubscription | null>(null)
    const [permissionDenied, setPermissionDenied] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if ('serviceWorker' in navigator && 'PushManager' in window) {
            setIsSupported(true)
            setPermissionDenied(Notification.permission === 'denied')
            navigator.serviceWorker
                .register('/sw.js', { scope: '/', updateViaCache: 'none' })
                .then((reg) => reg.pushManager.getSubscription().then(setSubscription))
                .catch((err) => setError(`Service worker failed to register: ${err instanceof Error ? err.message : String(err)}`))
                .finally(() => setReady(true))
        } else {
            setReady(true)
        }
    }, [])

    async function subscribeToPush() {
        setError(null)
        setLoading(true)
        try {
            if ((await Notification.requestPermission()) !== 'granted') {
                setPermissionDenied(true)
                return
            }
            const reg = await navigator.serviceWorker.ready
            const vapidKey = await getVapidPublicKey()
            if (!vapidKey) {
                setError('VAPID public key is not configured.')
                return
            }
            const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toUint8(vapidKey) })
            setSubscription(sub)
            const { data, error } = await updateUser({ subscription: JSON.stringify(sub) })
            if (!data) {
                setError(`Failed to save subscription: ${error ?? 'unknown error'}`)
                await sub.unsubscribe()
                setSubscription(null)
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
        } finally {
            setLoading(false)
        }
    }

    async function unsubscribeFromPush() {
        setError(null)
        setLoading(true)
        try {
            await subscription?.unsubscribe()
            setSubscription(null)
            await updateUser({ subscription: null })
        } catch (err) {
            setError(err instanceof Error ? err.message : String(err))
        } finally {
            setLoading(false)
        }
    }

    const status = !ready
        ? ''
        : !isSupported
          ? 'Not supported in this browser.'
          : permissionDenied
            ? 'Blocked. Allow notifications in your browser or device settings.'
            : subscription
              ? 'On. Tendril can nudge you here.'
              : 'Off. Turn on to get nudges even when Tendril is closed.'
    const on = !!subscription
    return (
        <label className='flex items-center gap-4 px-4 py-3.5 min-h-[3.25rem]'>
            <span className='flex-1 min-w-0'>
                <span className='block text-[15px]'>On this device</span>
                <small className={`block text-[13px] ${error ? 'text-destructive' : 'text-muted-foreground'}`}>{error ?? status}</small>
            </span>
            <button
                type='button'
                role='switch'
                aria-checked={on}
                aria-label='Push notifications on this device'
                disabled={!ready || !isSupported || permissionDenied || loading}
                onClick={on ? unsubscribeFromPush : subscribeToPush}
                className={
                    'relative w-11 h-[26px] shrink-0 rounded-full cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-default ' +
                    (on ? 'bg-brand' : 'bg-surface-3')
                }
            >
                <span className={`absolute top-[3px] left-[3px] size-5 rounded-full bg-foreground transition-transform duration-250 ${on ? 'translate-x-[18px]' : ''}`} />
            </button>
        </label>
    )
}
