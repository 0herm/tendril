'use client'

import { Bell, BarChart2, LayoutDashboard, LogOut, Settings, Sparkles, Star, Tv2 } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const navItems = [
    { href: '/account',               icon: LayoutDashboard, label: 'Overview',      exact: true },
    { href: '/account/for-you',       icon: Sparkles,        label: 'For You',       exact: false },
    { href: '/account/rate',          icon: Star,            label: 'Rate',          exact: false },
    { href: '/account/stats',         icon: BarChart2,       label: 'Stats',         exact: false },
    { href: '/account/streaming',     icon: Tv2,             label: 'Streaming',     exact: false },
    { href: '/account/notifications', icon: Bell,            label: 'Notifications', exact: false },
    { href: '/account/settings',      icon: Settings,        label: 'Settings',      exact: false },
]

const ITEM_STRIDE = 42

export default function AccountSidebar({ logoutAction }: { logoutAction: () => Promise<void> }) {
    const pathname = usePathname()
    const activeIndex = navItems.findIndex(({ href, exact }) => exact ? pathname === href : pathname.startsWith(href))

    return (
        <>
            {/* Mobile — horizontal scroll tab bar */}
            <nav aria-label='Account' className='sm:hidden -mx-5' style={{ viewTransitionName: 'account-nav' }}>
                <div className='flex overflow-x-auto noscroll px-5 py-2.5 gap-1.5'>
                    {navItems.map(({ href, label }, i) => {
                        const active = i === activeIndex
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={`pressable flex items-center gap-2 px-3.5 h-9 rounded-full text-sm font-medium whitespace-nowrap shrink-0 ${
                                    active
                                        ? 'bg-foreground text-background'
                                        : 'text-muted-foreground hover:text-foreground bg-white/5'
                                }`}
                            >
                                {label}
                            </Link>
                        )
                    })}
                    <div className='w-px bg-border/50 my-1 mx-0.5 shrink-0' />
                    <form action={logoutAction} className='flex shrink-0'>
                        <button
                            type='submit'
                            className={
                                'flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ' +
                                'transition-colors text-muted-foreground hover:text-destructive hover:bg-destructive/8 cursor-pointer'
                            }
                        >
                            Sign out
                        </button>
                    </form>
                </div>
            </nav>

            {/* Desktop */}
            <aside
                className='hidden sm:flex flex-col w-52 shrink-0 sticky overflow-y-auto noscroll'
                style={{
                    top: 'calc(3.5rem + env(safe-area-inset-top, 0px))',
                    height: 'calc(100vh - 3.5rem - env(safe-area-inset-top, 0px) - 1.25rem)',
                    viewTransitionName: 'account-sidebar',
                }}
            >
                <nav aria-label='Account' className='relative flex flex-col gap-0.5'>
                    {activeIndex >= 0 && (
                        <span
                            aria-hidden
                            className='absolute left-0 right-0 h-10 rounded-xl bg-ambient/8 border border-ambient/15 transition-transform duration-300 ease-spring'
                            style={{ transform: `translateY(${activeIndex * ITEM_STRIDE}px)` }}
                        />
                    )}
                    {navItems.map(({ href, icon: Icon, label }, i) => {
                        const active = i === activeIndex
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={`relative z-10 flex items-center gap-2.5 px-3 h-10 rounded-xl text-sm transition-colors ${
                                    active
                                        ? 'text-foreground font-medium'
                                        : 'text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <Icon className={`h-3.5 w-3.5 shrink-0 transition-colors ${active ? 'text-ambient' : ''}`} />
                                {label}
                            </Link>
                        )
                    })}
                </nav>

                {/* Sign out */}
                <div className='mt-auto pt-3 mb-4 border-t border-border/40'>
                    <form action={logoutAction}>
                        <button
                            type='submit'
                            className={
                                'flex w-full items-center gap-2.5 px-3 h-10 rounded-xl text-sm transition-colors cursor-pointer ' +
                                'text-muted-foreground hover:text-destructive hover:bg-destructive/8'
                            }
                        >
                            <LogOut className='h-3.5 w-3.5 shrink-0' />
                            Sign out
                        </button>
                    </form>
                </div>
            </aside>
        </>
    )
}
