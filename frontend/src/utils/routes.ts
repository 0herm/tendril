export const TABS = [
    { href: '/', label: 'Home', match: (p: string) => p === '/' },
    { href: '/discover', label: 'Discover', match: (p: string) => p.startsWith('/discover') },
    { href: '/search', label: 'Search', match: (p: string) => p.startsWith('/search') },
    { href: '/account', label: 'Account', match: (p: string) => p.startsWith('/account') },
]

export const tabOf = (path: string) => TABS.find((t) => t.match(path))

export const isSectionRoot = (path: string) =>
    tabOf(path)?.href === path || path.startsWith('/account') || path.startsWith('/passkey')
