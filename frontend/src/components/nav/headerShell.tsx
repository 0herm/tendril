'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

function isFullBleed(pathname: string) {
    return pathname === '/' || pathname === '/movie' || pathname === '/show' || pathname === '/collection'
}

export default function HeaderShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname()
    const sentinelRef = useRef<HTMLDivElement>(null)
    const [scrolled, setScrolled] = useState(false)

    useEffect(() => {
        const el = sentinelRef.current
        if (!el) return
        const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting))
        observer.observe(el)
        return () => observer.disconnect()
    }, [])

    const transparent = isFullBleed(pathname) && !scrolled

    return (
        <>
            <div ref={sentinelRef} aria-hidden className='absolute top-0 left-0 w-px h-10 pointer-events-none' />
            <header
                data-transparent={transparent ? '' : undefined}
                className={
                    'fixed top-0 left-0 right-0 z-50 print:hidden transition-[background-color,box-shadow] duration-300 ' +
                    (transparent
                        ? 'bg-linear-to-b from-black/60 to-transparent'
                        : 'bg-background/86 backdrop-blur-xl backdrop-saturate-140 shadow-[0_1px_0_var(--border)]')
                }
                style={{ paddingTop: 'env(safe-area-inset-top, 0px)', viewTransitionName: 'site-header' }}
            >
                <div className='relative h-(--hh)'>{children}</div>
            </header>
        </>
    )
}
