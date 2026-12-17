export function formatRuntime(minutes: number): string {
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h && m) return `${h}h ${m}m`
    if (h) return `${h}h`
    return `${m}m`
}

export const formatVotes = (n: number) => new Intl.NumberFormat('en', { notation: 'compact' }).format(n)
