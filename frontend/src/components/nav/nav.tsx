'use client'

import { Bell, Clapperboard, Search, User } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useEffect, useRef } from 'react'

import BackButton from '@/components/nav/backButton'
import SearchPalette from '@/components/nav/searchPalette'
import { TABS, isSubPage } from '@/utils/routes'
import { logout } from '@/utils/auth'
import { FeedItem, isNew, loadFeed, markRead, readAt, type FeedEntry } from '@/components/nav/notificationFeed'

const iconBtn =
    'relative grid place-items-center size-9 sm:size-[38px] rounded-full shrink-0 cursor-pointer bg-white/8 hover:bg-white/15 text-foreground ' +
    '[[data-transparent]_&]:bg-black/40 [[data-transparent]_&]:backdrop-blur-md'

const popover = 'fixed inset-auto m-0 top-[calc(var(--spacing-hh)-4px)] bg-surface-2 text-foreground shadow-[0_0_0_1px_oklch(1_0_0/0.1),0_20px_60px_-10px_#000]'

const menuItem = 'block w-full px-3 py-2.5 rounded-[9px] text-left text-[15px] hover:bg-surface-3 cursor-pointer'

export default function NavBar() {
    const [paletteOpen, setPaletteOpen] = useState(false)
    const [shortcut, setShortcut] = useState('Ctrl K')
    const menuRef = useRef<HTMLDivElement>(null)
    const bellRef = useRef<HTMLDivElement>(null)
    const [feed, setFeed] = useState<FeedEntry[]>([])
    const [since, setSince] = useState('')
    const [listSince, setListSince] = useState('')
    const pathname = usePathname()
    const sub = isSubPage(pathname)

    useEffect(() => {
        if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut('⌘K')
        const down = (e: KeyboardEvent) => {
            if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                setPaletteOpen(true)
            }
        }
        document.addEventListener('keydown', down)
        setSince(readAt())
        loadFeed(6)
            .then(setFeed)
            .catch(() => {})
        const bell = bellRef.current
        const onToggle = (e: Event) => {
            if ((e as ToggleEvent).newState !== 'open') return
            setListSince(readAt())
            markRead()
            setTimeout(() => setSince(readAt()), 400)
            loadFeed(6)
                .then(setFeed)
                .catch(() => {})
        }
        bell?.addEventListener('toggle', onToggle)
        return () => {
            document.removeEventListener('keydown', down)
            bell?.removeEventListener('toggle', onToggle)
        }
    }, [])

    const closeMenu = () => menuRef.current?.hidePopover()
    const closeBell = () => bellRef.current?.hidePopover()
    const unread = feed.filter((e) => isNew(e, since)).length

    return (
        <div className='flex items-center gap-2.5 sm:gap-7 w-full h-full px-gx'>
            {sub && <BackButton className='sm:-mr-3' />}
            <Link href='/' className={`flex items-center gap-2 shrink-0 ${sub ? 'max-sm:hidden' : ''}`}>
                <Clapperboard className='size-[22px] text-brand' />
                <span className='font-display font-extrabold [font-stretch:120%] text-lg leading-none tracking-[-0.01em]'>Tendril</span>
            </Link>

            <nav aria-label='Main' className='hidden sm:flex gap-4 min-[1100px]:gap-5.5'>
                {TABS.map((t) => (
                    <Link
                        key={t.href}
                        href={t.href}
                        aria-current={t.match(pathname) ? 'page' : undefined}
                        className='text-[15px] font-medium text-subtle-foreground hover:text-foreground aria-[current=page]:text-foreground'
                    >
                        {t.label}
                    </Link>
                ))}
            </nav>

            <div className='ml-auto flex items-center gap-2.5 sm:gap-3'>
                <button
                    type='button'
                    onClick={() => setPaletteOpen(true)}
                    className={
                        'hidden min-[860px]:flex items-center gap-2.5 w-45 min-[1100px]:w-65 px-3.5 py-[9px] rounded-full cursor-pointer ' +
                        'bg-white/8 hover:bg-white/13 text-muted-foreground text-sm text-left backdrop-blur-xl ' +
                        '[[data-transparent]_&]:bg-black/50 [[data-transparent]_&]:text-subtle-foreground'
                    }
                >
                    <Search className='size-[18px] shrink-0' />
                    <span className='truncate'>Search titles</span>
                    <kbd className='ml-auto font-sans text-xs font-medium pointer-coarse:hidden'>{shortcut}</kbd>
                </button>
                <button type='button' onClick={() => setPaletteOpen(true)} className={`${iconBtn} min-[860px]:hidden`} aria-label='Search'>
                    <Search className='size-[18px]' />
                </button>
                <button type='button' popoverTarget='bell-menu' className={iconBtn} aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}>
                    <Bell className='size-[18px]' />
                    {unread > 0 && <span className='absolute top-[7px] right-[8px] size-2 rounded-full bg-brand shadow-[0_0_0_2px_var(--background)]' />}
                </button>
                <div
                    ref={bellRef}
                    id='bell-menu'
                    popover='auto'
                    role='dialog'
                    aria-label='Notifications'
                    className={`${popover} right-3 sm:right-[calc(var(--gx)+48px)] w-[min(360px,calc(100vw-24px))] max-h-[70dvh] overflow-y-auto px-4.5 pt-1 pb-3.5 rounded-2xl`}
                >
                    <h3 className='mt-3 mb-1 text-[15px] font-semibold'>Notifications</h3>
                    {feed.length ? (
                        feed.map((e) => <FeedItem key={e.id} e={e} fresh={isNew(e, listSince)} small onClick={closeBell} />)
                    ) : (
                        <p className='mt-1.5 mb-3 text-sm text-muted-foreground'>You’re all caught up.</p>
                    )}
                    <div className='flex justify-between pt-2.5 border-t border-border text-sm font-semibold'>
                        <Link href='/library/notifications' onClick={closeBell} className='hover:underline'>
                            Settings and history
                        </Link>
                        <Link href='/upcoming' onClick={closeBell} className='hover:underline'>
                            Upcoming
                        </Link>
                    </div>
                </div>
                <button type='button' popoverTarget='account-menu' aria-label='Account menu' className={iconBtn}>
                    <User className='size-[18px]' />
                </button>
                <div ref={menuRef} id='account-menu' popover='auto' role='menu' className={`${popover} right-3 sm:right-gx w-55 p-1.5 rounded-[14px]`}>
                    <Link role='menuitem' href='/library' onClick={closeMenu} className={menuItem}>
                        Library
                    </Link>
                    <Link role='menuitem' href='/library/stats' onClick={closeMenu} className={menuItem}>
                        Stats
                    </Link>
                    <Link role='menuitem' href='/library/streaming' onClick={closeMenu} className={menuItem}>
                        Streaming services
                    </Link>
                    <Link role='menuitem' href='/library/settings' onClick={closeMenu} className={menuItem}>
                        Settings
                    </Link>
                    <button
                        role='menuitem'
                        type='button'
                        onClick={async () => {
                            await logout()
                            window.location.assign('/passkey/login')
                        }}
                        className={menuItem}
                    >
                        Sign out
                    </button>
                </div>
            </div>

            <SearchPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        </div>
    )
}
