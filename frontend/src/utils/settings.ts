import { getUserSettings } from './queries'

type AppSettings = { region: string; language: string; timezone: string; include_adult: boolean }

const DEFAULTS: AppSettings = { region: 'GB', language: 'en-GB', timezone: 'Europe/London', include_adult: false }

let settings: Promise<AppSettings> | undefined

export const getAppSettings = () => settings ??= getUserSettings().then(({ data }) => ({ ...DEFAULTS, ...data }))
