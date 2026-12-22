'use client'

import { useEffect, useState } from 'react'

const cache = new Map<string, unknown>()

export function useLoad<T>(key: string, load: () => Promise<T>): T | undefined {
    const [state, setState] = useState<{ key: string; data?: T; error?: unknown }>(() => ({ key, data: cache.get(key) as T | undefined }))

    useEffect(() => {
        let live = true
        setState({ key, data: cache.get(key) as T | undefined })
        load().then(
            (data) => {
                cache.set(key, data)
                if (live) setState({ key, data })
            },
            (error) => {
                if (live) setState({ key, error })
            },
        )
        return () => {
            live = false
        }
    }, [key])

    if (state.error) throw state.error
    return state.key === key ? state.data : (cache.get(key) as T | undefined)
}
