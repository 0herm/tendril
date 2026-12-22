'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Star } from 'lucide-react'
import { setRating } from '@/utils/queries'
import { plural, tmdbImg } from '@/utils/format'
import { buttonClasses } from '@/ui/button'
import { Empty } from '@/components/library/library'

export type RateItem = {
    tmdbId: number
    type: MediaType
    title: string
    poster: string | null
    date: string
    overview: string
    vote: number
    seen: boolean
}

const KEY = 'rate-skipped'
export function skipped() {
    try {
        return new Set<number>(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
    } catch {
        return new Set<number>()
    }
}
function skip(id: number) {
    try {
        localStorage.setItem(KEY, JSON.stringify([...skipped(), id].slice(-500)))
    } catch {
        /* private mode: skip for this visit only */
    }
}

export default function RateClient({ items }: { items: RateItem[] }) {
    const [queue, setQueue] = useState(items)
    const [hover, setHover] = useState(0)
    const [error, setError] = useState('')
    const firstStar = useRef<HTMLButtonElement>(null)
    const acted = useRef(false)
    const t = queue[0]

    useEffect(() => {
        if (acted.current) firstStar.current?.focus({ preventScroll: true })
    }, [t])

    if (!t) return <Empty cta={{ href: '/for-you', label: 'See For you' }}>You’ve gone through everything there is to rate. Nice.</Empty>

    function next() {
        acted.current = true
        setHover(0)
        setQueue((q) => q.slice(1))
    }
    async function rate(n: number) {
        next()
        const { error } = await setRating(t.tmdbId, t.type, t.title, n)
        setError(error ? `Couldn’t save your rating for ${t.title}.` : '')
    }

    const facts = [t.type === 'movie' ? 'Movie' : 'TV series', t.date.slice(0, 4)].filter(Boolean)
    const href = `/${t.type}?id=${t.tmdbId}`
    return (
        <>
            <div
                key={t.tmdbId}
                className={
                    'grid sm:grid-cols-[260px_minmax(0,1fr)] items-center gap-4 sm:gap-10 max-w-[900px] p-4.5 sm:p-7 rounded-[22px] bg-surface-1 ' +
                    'animate-[rise-in_350ms_var(--ease-out)_both]'
                }
            >
                <Link href={href} className='block w-[150px] sm:w-auto aspect-2/3 rounded-xl overflow-hidden bg-surface-2'>
                    {t.poster && <img src={tmdbImg(t.poster, 'w342')} alt={t.title} className='size-full object-cover' />}
                </Link>
                <div className='min-w-0'>
                    <div className='label'>
                        {t.seen ? 'You watched this' : 'Seen it?'} · {queue.length} to go
                    </div>
                    <h2 className='mt-2 mb-2.5 display text-[30px] sm:text-[40px] leading-none wrap-anywhere'>
                        <Link href={href} className='hover:underline decoration-2 underline-offset-4'>
                            {t.title}
                        </Link>
                    </h2>
                    <div className='flex flex-wrap items-center gap-x-2 text-sm text-subtle-foreground'>
                        {facts.map((f) => (
                            <span key={f} className='after:content-["·"] after:ml-2 after:text-white/30'>
                                {f}
                            </span>
                        ))}
                        <span className='inline-flex items-center gap-1 font-semibold text-foreground'>
                            <Star className='size-[13px] fill-star stroke-none' />
                            {t.vote.toFixed(1)}
                        </span>
                    </div>
                    {t.overview && <p className='mt-3 mb-5 line-clamp-3 text-subtle-foreground'>{t.overview}</p>}
                    <div role='group' aria-label='Your rating' className='flex -ml-1.5' onMouseLeave={() => setHover(0)}>
                        {[1, 2, 3, 4, 5].map((i) => (
                            <button
                                key={i}
                                ref={i === 1 ? firstStar : undefined}
                                type='button'
                                aria-label={plural(i, 'star')}
                                onClick={() => rate(i)}
                                onMouseEnter={() => setHover(i)}
                                onFocus={() => setHover(i)}
                                onBlur={() => setHover(0)}
                                className={`p-1.5 cursor-pointer transition-colors ${i <= hover ? 'text-star' : 'text-white/22'}`}
                            >
                                <Star className='size-9 sm:size-10 fill-current stroke-none transition-transform duration-200 hover:scale-110' />
                            </button>
                        ))}
                    </div>
                    <button
                        type='button'
                        onClick={() => {
                            skip(t.tmdbId)
                            next()
                        }}
                        className={buttonClasses('glass', 'sm', 'mt-4.5')}
                    >
                        {t.seen ? 'Skip' : 'Haven’t seen it'}
                    </button>
                </div>
            </div>
            {error && (
                <p role='alert' className='mt-3 text-sm text-destructive'>
                    {error}
                </p>
            )}
        </>
    )
}
