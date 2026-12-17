'use client'

import { Home, Search, User, Compass } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { TABS } from '@/utils/routes'

const ICONS: Record<string, React.ElementType> = { '/': Home, '/discover': Compass, '/search': Search, '/account': User }

export default function BottomNav() {
    const pathname = usePathname()

    if (pathname.startsWith('/passkey')) return null

    const activeIndex = TABS.findIndex((t) => t.match(pathname))

    return (
        <nav
            aria-label='Main'
            className='fixed bottom-0 left-0 right-0 sm:hidden z-50 pointer-events-none'
            style={{
                paddingBottom: 'max(0.75rem, calc(env(safe-area-inset-bottom, 0px) - 12px))',
            }}
        >
            <div
                aria-hidden
                className='absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-background via-background/70 to-transparent'
                style={{ viewTransitionName: 'bottom-fade' }}
            />
            <div
                style={{ viewTransitionName: 'bottom-nav' }}
                className={
                    'pointer-events-auto relative mx-4 flex items-stretch h-16 p-1.5 rounded-[26px] ' +
                    'bg-surface-2/65 backdrop-blur-2xl backdrop-saturate-150 border border-white/10 ' +
                    'shadow-[inset_0_1px_0_oklch(1_0_0/0.08),0_18px_40px_-12px_oklch(0_0_0/0.8)]'
                }
            >
                {activeIndex >= 0 && (
                    <span
                        aria-hidden
                        className='absolute top-1.5 bottom-1.5 left-1.5 rounded-[20px] bg-white/10 border border-white/8 transition-transform duration-500 ease-spring'
                        style={{ width: `calc((100% - 0.75rem) / ${TABS.length})`, transform: `translateX(${activeIndex * 100}%)` }}
                    />
                )}
                {TABS.map(({ href, label }, i) => {
                    const active = i === activeIndex
                    const Icon = ICONS[href]
                    return (
                        <Link
                            key={href}
                            href={href}
                            aria-current={active ? 'page' : undefined}
                            className={
                                'pressable relative flex flex-1 flex-col items-center justify-center gap-1 ' +
                                (active ? 'text-foreground' : 'text-muted-foreground')
                            }
                        >
                            <Icon className={`h-[1.3rem] w-[1.3rem] transition-colors duration-300 ${active ? 'text-brand' : ''}`} strokeWidth={active ? 2.25 : 1.75} />
                            <span className='text-[10px] font-semibold leading-none'>{label}</span>
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
