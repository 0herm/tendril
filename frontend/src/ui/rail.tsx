'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

export function Rail({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    const ref = useRef<HTMLDivElement>(null)
    const [atStart, setAtStart] = useState(true)
    const [atEnd, setAtEnd] = useState(false)

    function update() {
        const r = ref.current
        if (!r) return
        setAtStart(r.scrollLeft < 8)
        setAtEnd(r.scrollLeft + r.clientWidth > r.scrollWidth - 8)
    }

    useEffect(() => {
        const r = ref.current
        if (!r) return
        update()
        const ro = new ResizeObserver(update)
        ro.observe(r)
        return () => ro.disconnect()
    }, [])

    const arrow = (dir: -1 | 1, disabled: boolean) => (
        <button
            type='button'
            tabIndex={-1}
            aria-hidden
            disabled={disabled}
            onClick={() =>
                ref.current?.scrollBy({
                    left: dir * ref.current.clientWidth * 0.8,
                    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
                })
            }
            className={
                'absolute top-2 bottom-11 z-3 w-14 hidden sm:grid place-items-center opacity-0 transition-opacity duration-250 cursor-pointer ' +
                'group-hover/rail:opacity-100 disabled:opacity-0! disabled:pointer-events-none from-background to-transparent ' +
                (dir < 0 ? 'left-0 bg-linear-to-r' : 'right-0 bg-linear-to-l')
            }
        >
            <span className='grid place-items-center size-[38px] rounded-full bg-[oklch(0.12_0_0/0.8)] ring-1 ring-border'>
                {dir < 0 ? <ChevronLeft className='size-5' /> : <ChevronRight className='size-5' />}
            </span>
        </button>
    )

    return (
        <div className='group/rail relative -mx-gx'>
            <div
                ref={ref}
                onScroll={update}
                className={
                    'flex gap-3 sm:gap-4.5 overflow-x-auto overscroll-x-contain noscroll px-gx pt-2 -mt-2 pb-2 ' +
                    `snap-x snap-mandatory scroll-px-gx *:snap-start *:shrink-0 ${className}`
                }
            >
                {children}
            </div>
            {arrow(-1, atStart)}
            {arrow(1, atEnd)}
        </div>
    )
}
