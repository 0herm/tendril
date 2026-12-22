import { useEffect, useState } from 'react'
import { getUserSettings } from './queries'

type AppSettings = {
    region: string
    language: string
    timezone: string
    include_adult: boolean
    original_title?: boolean
    streaming_providers?: number[] | null
}

const DEFAULTS: AppSettings = { region: 'GB', language: 'en-GB', timezone: 'Europe/London', include_adult: false }

let settings: Promise<AppSettings> | undefined
let loaded: AppSettings | undefined

export const getAppSettings = () => (settings ??= getUserSettings().then(({ data }) => (loaded = { ...DEFAULTS, ...data })))

export const forgetAppSettings = () => {
    settings = undefined
}

export function useAppSettings() {
    const [s, setS] = useState(loaded)
    useEffect(() => {
        getAppSettings().then(setS)
    }, [])
    return s
}
