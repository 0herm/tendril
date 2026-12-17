export function formatRuntime(minutes: number): string {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h && m) return `${h}h ${m}m`
    if (h) return `${h}h`
    return `${m}m`
}

export const formatVotes = (n: number) => new Intl.NumberFormat('en', { notation: 'compact' }).format(n)

export const names = (items?: { name: string }[]) => items?.map((i) => i.name).join(', ') || null

export function formatDate(date: string | undefined, locale: string) {
    const d = date ? new Date(date) : null
    return d && !isNaN(d.getTime()) ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(d) : null
}

export const formatMoney = (n: number, locale: string) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(n)

export function languageName(code: string, locale: string) {
    try {
        return new Intl.DisplayNames([locale], { type: 'language' }).of(code) ?? code
    } catch {
        return code.toUpperCase()
    }
}
