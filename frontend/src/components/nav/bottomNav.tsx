'use client'

import { CalendarDays, Compass, Home, Library, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { TABS } from '@/utils/routes'

const ICONS: Record<string, React.ElementType> = { '/': Home, '/discover': Compass, '/upcoming': CalendarDays, '/for-you': Sparkles, '/library': Library }

export default function BottomNav() {
    const pathname = usePathname()

    return (
        <nav
            aria-label='Main'
            className='fixed bottom-0 inset-x-0 z-50 sm:hidden flex justify-around px-1 pt-2 bg-background/90 backdrop-blur-xl border-t border-border'
            style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom, 0px))', viewTransitionName: 'bottom-nav' }}
        >
            {TABS.map(({ href, label, match }) => {
                const Icon = ICONS[href]
                return (
                    <Link
                        key={href}
                        href={href}
                        aria-current={match(pathname) ? 'page' : undefined}
                        className='flex flex-col items-center gap-[3px] min-w-14 text-[11px] font-medium text-muted-foreground aria-[current=page]:text-foreground'
                    >
                        <Icon className='size-[22px]' />
                        {label}
                    </Link>
                )
            })}
        </nav>
    )
}
