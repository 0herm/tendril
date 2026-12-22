export function formatRuntime(minutes: number): string {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h && m) return `${h}h ${m}m`
    if (h) return `${h}h`
    return `${m}m`
}

export function languageName(code: string, locale: string) {
    try {
        return new Intl.DisplayNames([locale], { type: 'language' }).of(code) ?? code
    } catch {
        return code.toUpperCase()
    }
}

export const tmdbImg = (path: string | null | undefined, size = 'w342') => (path ? `https://image.tmdb.org/t/p/${size}${path}` : '')

type Titled = { title?: string; name?: string; original_title?: string; original_name?: string; original_language?: string; images?: { logos: ImageItem[] } }

export function pickLogo(d?: Titled | null, original?: boolean) {
    const logos = d?.images?.logos
    if (original) return logos?.find((l) => l.iso_639_1 === d?.original_language) ?? null
    return logos?.find((l) => l.iso_639_1 === 'en') ?? logos?.[0] ?? null
}

export const displayTitle = (d: Titled, original?: boolean) => (original ? (d.original_title ?? d.original_name) : undefined) ?? d.title ?? d.name ?? ''

export const releaseDate = (d: { release_date?: string | null; first_air_date?: string | null }) => d.release_date || d.first_air_date || ''

export const logoWidth = (aspect: number, w: number, h: number) => Math.round(Math.min(w, Math.sqrt(w * h * 0.6 * aspect), h * aspect))

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()

export const daysUntil = (date: string) => Math.round((midnight(new Date(`${date}T00:00:00`)) - midnight(new Date())) / 864e5)

export const fmtDate = (date: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
    new Intl.DateTimeFormat('en-GB', o).format(new Date(`${date}T12:00:00`))

export function when(date: string) {
    const n = daysUntil(date)
    if (n === 0) return 'Today'
    if (n === 1) return 'Tomorrow'
    if (n === -1) return 'Yesterday'
    if (n > 1 && n < 7) return `In ${n} days`
    if (n < 0 && n > -7) return `${-n} days ago`
    return fmtDate(date, Math.abs(n) > 300 ? undefined : { day: 'numeric', month: 'short' })
}

export const realEpisodeName = (name?: string | null) => (name && !/^Episode \d+$/.test(name) ? name : '')

export function serviceSub(item: MediaItemProps, services: number[], region: string) {
    const d = item as { release_date?: string; first_air_date?: string; 'watch/providers'?: WatchProviders }
    const date = d.release_date ?? d.first_air_date
    if (date && daysUntil(date) > 0) return when(date)
    const flatrate = d['watch/providers']?.results?.[region]?.flatrate ?? []
    return (flatrate.find((p) => services.includes(p.provider_id)) ?? flatrate[0])?.provider_name ?? ''
}

export const plural = (n: number, word: string, pl = `${word}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? word : pl}`

export const whenIn = (date: string) => {
    const w = when(date)
    return /^\d/.test(w) ? `on ${w}` : w[0].toLowerCase() + w.slice(1)
}

export function countryName(code: string) {
    try {
        return new Intl.DisplayNames(['en-GB'], { type: 'region' }).of(code) ?? code
    } catch {
        return code
    }
}
