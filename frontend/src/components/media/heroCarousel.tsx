'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { Star } from 'lucide-react'
import config from '@config'
import { armSharedElement, rememberOrigin } from '@/utils/viewTransition'
import { getAmbientColor } from '@/utils/ambient'

const INTERVAL = 6000
const isPhone = () => window.matchMedia('(max-width: 639px)').matches

export default function HeroCarousel({ items }: { items: TrendingItemProps[] }) {
    const [current, setCurrent] = useState(0)
    const [ambient, setAmbient] = useState<Record<number, string>>({})
    const ids = items.map((i) => i.id).join()
    useEffect(() => {
        let live = true
        Promise.all(items.map((i) => getAmbientColor(i.poster_path))).then((colors) => {
            if (live) setAmbient(Object.fromEntries(items.flatMap((i, n) => (colors[n] ? [[i.id, colors[n]]] : []))))
        })
        return () => { live = false }
    }, [ids])
    const [paused, setPaused] = useState(false)
    const scrollRef = useRef<HTMLDivElement>(null)
    const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

    function scrollTo(index: number) {
        const el = scrollRef.current
        const slide = el?.children[index] as HTMLElement | undefined
        if (!el || !slide) return
        el.scrollTo({ left: slide.offsetLeft + slide.offsetWidth / 2 - el.clientWidth / 2, behavior: 'smooth' })
    }

    useEffect(() => {
        if (paused || items.length < 2) return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const timer = setTimeout(() => {
            const next = (current + 1) % items.length
            setCurrent(next)
            scrollTo(next)
        }, INTERVAL)
        return () => clearTimeout(timer)
    }, [current, paused, items.length])

    function handleScroll() {
        if (scrollTimer.current) clearTimeout(scrollTimer.current)
        scrollTimer.current = setTimeout(() => {
            const el = scrollRef.current
            if (!el) return
            const centre = el.scrollLeft + el.clientWidth / 2
            const slides = Array.from(el.children as HTMLCollectionOf<HTMLElement>)
            const dist = (s: HTMLElement) => Math.abs(s.offsetLeft + s.offsetWidth / 2 - centre)
            setCurrent(slides.indexOf(slides.reduce((a, b) => (dist(b) < dist(a) ? b : a))))
        }, 60)
    }

    function goTo(index: number) {
        setCurrent(index)
        scrollTo(index)
    }

    if (!items.length) return null
    const glow = ambient[items[current]?.id]

    return (
        <div
            className='relative w-full overflow-hidden pt-[calc(3.5rem+env(safe-area-inset-top,0px)+0.5rem)] sm:pt-0 sm:h-[clamp(340px,62vh,640px)]'
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onTouchStart={() => setPaused(true)}
            onTouchEnd={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
        >
            <div
                aria-hidden
                className='sm:hidden absolute inset-x-0 top-0 h-[85%] pointer-events-none opacity-40 transition-[background-color] duration-700'
                style={{
                    backgroundColor: glow ?? 'transparent',
                    maskImage: 'radial-gradient(60% 55% at 50% 45%, black, transparent)',
                    WebkitMaskImage: 'radial-gradient(60% 55% at 50% 45%, black, transparent)',
                }}
            />

            <div
                ref={scrollRef}
                className={
                    'relative flex sm:h-full overflow-x-auto overscroll-x-contain noscroll snap-x snap-mandatory ' +
                    'gap-3 px-[14vw] sm:gap-0 sm:px-0'
                }
                onScroll={handleScroll}
            >
                {items.map((item, i) => {
                    const title = item.title ?? item.name ?? ''
                    const year = (item.release_date ?? (item as { first_air_date?: string }).first_air_date ?? '').split('-')[0]
                    const rating = item.vote_average > 0 ? item.vote_average.toFixed(1) : null
                    const mediaType = item.media_type === 'tv' ? 'show' : 'movie'
                    const slideAmbient = ambient[item.id]

                    return (
                        <div
                            key={item.id}
                            data-hero-slide
                            className='relative shrink-0 w-[72vw] sm:w-full sm:h-full snap-center sm:snap-start flex flex-col gap-3 sm:block'
                        >
                            <div
                                data-hero-art
                                className={
                                    'relative aspect-2/3 sm:aspect-auto sm:absolute sm:inset-0 overflow-hidden bg-muted ' +
                                    'rounded-[22px] sm:rounded-none shadow-float sm:shadow-none ring-1 ring-white/10 sm:ring-0'
                                }
                            >
                                <picture>
                                    <source media='(min-width: 640px)' srcSet={`${config.url.BACKDROP_URL}${item.backdrop_path}`} />
                                    <img
                                        src={`${config.url.IMAGE_URL}${item.poster_path}`}
                                        alt={title}
                                        className='absolute inset-0 h-full w-full object-cover sm:object-[center_30%]'
                                        loading={i < 2 ? 'eager' : 'lazy'}
                                        fetchPriority={i === 0 ? 'high' : 'auto'}
                                        decoding='async'
                                    />
                                </picture>

                                <div className='hidden sm:block absolute inset-0 bg-linear-to-t from-background from-[8%] via-background/55 via-[42%] to-transparent' />
                                <div className='hidden sm:block absolute inset-0 bg-linear-to-r from-background/60 via-background/10 to-transparent' />
                                {slideAmbient && (
                                    <div
                                        aria-hidden
                                        className='hidden sm:block absolute inset-x-0 bottom-0 h-2/3 pointer-events-none'
                                        style={{
                                            background: `radial-gradient(70% 85% at 22% 100%, color-mix(in oklab, ${slideAmbient} 22%, transparent), transparent 70%)`,
                                        }}
                                    />
                                )}
                            </div>

                            <Link
                                href={`/${mediaType}?id=${item.id}`}
                                onClick={(e) => {
                                    const slide = e.currentTarget.closest<HTMLElement>('[data-hero-slide]')!
                                    if (isPhone()) {
                                        armSharedElement('active-poster', slide.querySelector<HTMLElement>('[data-hero-art]')!)
                                        sessionStorage.setItem('vt-hero', JSON.stringify({
                                            poster: item.poster_path, backdrop: item.backdrop_path, title, type: mediaType,
                                            rating, year, overview: item.overview ?? '',
                                        }))
                                        rememberOrigin('poster', '')
                                    } else {
                                        armSharedElement('media-backdrop', slide)
                                        rememberOrigin('backdrop', String(item.id))
                                    }
                                }}
                                className='absolute inset-0 z-[1] rounded-[22px] sm:rounded-none'
                                aria-label={title}
                            />

                            <div className='text-center sm:text-left sm:absolute sm:bottom-0 sm:left-0 sm:p-10 sm:pb-14 sm:max-w-[55%]'>
                                <h2
                                    className={
                                        'display text-foreground sm:text-white leading-snug sm:leading-[1.02] line-clamp-1 sm:line-clamp-2 sm:mb-3 ' +
                                        'text-[1.0625rem] sm:text-[clamp(2.25rem,4.5vw,4rem)] sm:[text-shadow:0_2px_24px_rgba(0,0,0,0.85)]'
                                    }
                                >
                                    {title}
                                </h2>
                                <div
                                    className={
                                        'flex items-center justify-center sm:justify-start gap-2.5 mt-1 sm:mt-0 ' +
                                        'text-xs font-medium tracking-wide text-muted-foreground sm:text-white/60'
                                    }
                                >
                                    {rating && (
                                        <span className='flex items-center gap-1 text-foreground/90 sm:text-white/90 tabular-nums'>
                                            <Star className='h-3 w-3 fill-yellow-400 stroke-none' />
                                            {rating}
                                        </span>
                                    )}
                                    {year && <span className='tabular-nums'>{year}</span>}
                                    <span className='capitalize'>{mediaType}</span>
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            <div className='relative sm:absolute sm:bottom-0 sm:left-1/2 sm:-translate-x-1/2 flex items-center justify-center z-10'>
                {items.map((_, i) => (
                    <button
                        key={i}
                        onClick={() => goTo(i)}
                        aria-label={`Slide ${i + 1}`}
                        aria-current={i === current ? 'true' : undefined}
                        className='group/dot flex items-center h-11 px-[5px] cursor-pointer'
                    >
                        <span
                            className={`relative block h-1 rounded-full overflow-hidden transition-[width,background-color] duration-500 ease-spring ${
                                i === current ? 'w-8 bg-white/25' : 'w-4 bg-white/20 group-hover/dot:bg-white/40'
                            }`}
                        >
                            {i === current && (
                                <span
                                    key={current}
                                    aria-hidden
                                    className='absolute inset-y-0 left-0 bg-white rounded-full'
                                    style={{
                                        animation: `hero-progress ${INTERVAL}ms linear both`,
                                        animationPlayState: paused ? 'paused' : 'running',
                                    }}
                                />
                            )}
                        </span>
                    </button>
                ))}
            </div>
        </div>
    )
}
