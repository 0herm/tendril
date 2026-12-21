export const TABS = [
    { href: '/', label: 'Home', match: (p: string) => p === '/' },
    { href: '/discover', label: 'Discover', match: (p: string) => p.startsWith('/discover') },
    { href: '/upcoming', label: 'Upcoming', match: (p: string) => p.startsWith('/upcoming') },
    { href: '/for-you', label: 'For you', match: (p: string) => p.startsWith('/for-you') },
    { href: '/library', label: 'Library', match: (p: string) => p.startsWith('/library') },
]

export const isSubPage = (path: string) => !TABS.some((t) => t.href === path)

export function parentOf(path: string) {
    if (path.startsWith('/discover')) return '/discover'
    if (path === '/library/list') return '/library/lists'
    if (path === '/library/rate') return '/library/watched'
    if (path.startsWith('/library')) return '/library'
    return '/'
}
