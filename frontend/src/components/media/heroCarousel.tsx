'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, Pause, Play, Plus, Star } from 'lucide-react'
import { Button } from '@/ui/button'
import { TrailerButton } from '@/components/media/trailerButton'
import { useMediaState } from '@/components/watched/mediaStateContext'
import { addMedia, removeMedia } from '@/utils/queries'
import { armSharedElement, rememberOrigin } from '@/utils/viewTransition'
import { daysUntil, displayTitle, logoWidth, pickLogo, tmdbImg, when } from '@/utils/format'

const INTERVAL = 8000

export type HeroItem = { item: TrendingItemProps; details: MovieDetailsProps | ShowDetailsProps | null; rank: number }

function WatchlistButton({ id, type }: { id: number; type: MediaType }) {
    const ms = useMediaState()
    const on = ms?.isListed(id) ?? false
    async function toggle() {
        if (!ms?.listId) return
        const { data, error } = on ? await removeMedia(id, ms.listId) : await addMedia(id, type, ms.listId)
        if (error) {
            console.error(error)
            return
        }
        if (data) ms.setListed(id, !on)
    }
    return (
        <Button variant={on ? 'glass' : 'default'} onClick={toggle} aria-pressed={on} className='max-sm:h-[42px] max-sm:px-4'>
            {on ? <Check className='size-[18px]' /> : <Plus className='size-[18px]' />}
            {on ? 'On your watchlist' : 'Add to watchlist'}
        </Button>
    )
}

function HeroCopy({ item, details, rank, original }: HeroItem & { original?: boolean }) {
    const title = displayTitle(item, original)
    const type: MediaType = item.media_type === 'tv' ? 'show' : 'movie'
    const date = item.release_date ?? (item as { first_air_date?: string }).first_air_date ?? ''
    const genre = details?.genres?.[0]?.name
    const logo = pickLogo(details, original)
    const videos = details?.videos?.results ?? []
    const facts = [date && daysUntil(date) > 0 ? `Out ${when(date)}` : date.slice(0, 4), genre].filter(Boolean)

    return (
        <>
            <h2 className='mb-3.5 sm:mb-4.5 display text-[40px] sm:text-[64px] leading-[0.95] tracking-[-0.035em]'>
                {logo ? (
                    <>
                        <img
                            src={tmdbImg(logo.file_path, 'w500')}
                            alt=''
                            className='max-w-full h-auto object-contain object-left-bottom drop-shadow-[0_4px_24px_oklch(0_0_0/0.5)]'
                            style={{ width: logoWidth(logo.aspect_ratio || 3, 420, 130) }}
                        />
                        <span className='sr-only'>{title}</span>
                    </>
                ) : (
                    title
                )}
            </h2>
            <div className='flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm text-subtle-foreground'>
                <b className='inline-grid place-items-center h-[22px] px-[7px] rounded-md bg-foreground text-primary-foreground text-xs font-bold tabular-nums'>#{rank}</b>
                <span>Trending</span>
                {facts.map((f) => (
                    <span key={f} className='contents'>
                        <span className='text-white/30'>·</span>
                        <span>{f}</span>
                    </span>
                ))}
                {item.vote_average > 0 && (
                    <>
                        <span className='text-white/30'>·</span>
                        <span className='inline-flex items-center gap-1 font-semibold text-foreground'>
                            <Star className='size-[13px] fill-star stroke-none' />
                            {item.vote_average.toFixed(1)}
                        </span>
                    </>
                )}
            </div>
            <div className='flex flex-wrap items-center gap-2.5 mt-5 sm:mt-6.5 pointer-events-auto'>
                <WatchlistButton id={item.id} type={type} />
                {videos.length > 0 && <TrailerButton videos={videos} round />}
            </div>
        </>
    )
}

export default function HeroCarousel({ items, original }: { items: HeroItem[]; original?: boolean }) {
    const [current, setCurrent] = useState(0)
    const [paused, setPaused] = useState(false)
    const touchX = useRef<number | null>(null)
    const bgRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPaused(true)
    }, [])

    if (!items.length) return null
    const go = (i: number) => setCurrent((i + items.length) % items.length)
    const active = items[current]
    const type = active.item.media_type === 'tv' ? 'show' : 'movie'
    const title = displayTitle(active.item)

    return (
        <div
            data-full-bleed
            className={
                'relative flex flex-col justify-end min-[860px]:flex-row min-[860px]:justify-start min-[860px]:items-end overflow-hidden ' +
                'h-[min(600px,78vh)] sm:h-[min(780px,82vh)] sm:min-h-[560px]'
            }
            onTouchStart={(e) => {
                touchX.current = e.touches[0].clientX
            }}
            onTouchEnd={(e) => {
                if (touchX.current === null) return
                const dx = e.changedTouches[0].clientX - touchX.current
                touchX.current = null
                if (Math.abs(dx) > 50) go(current + (dx < 0 ? 1 : -1))
            }}
        >
            <div ref={bgRef} aria-hidden className='absolute inset-0'>
                {items.map(({ item }, i) => {
                    const near = Math.abs(i - current) <= 1 || Math.abs(i - current) === items.length - 1
                    const b = item.backdrop_path
                    return (
                        <img
                            key={item.id}
                            src={near ? tmdbImg(b, 'w1280') : undefined}
                            srcSet={near ? `${tmdbImg(b, 'w780')} 780w, ${tmdbImg(b, 'w1280')} 1280w, ${tmdbImg(b, 'original')} 1920w` : undefined}
                            sizes='100vw'
                            alt=''
                            fetchPriority={i === current ? 'high' : 'low'}
                            className={
                                'absolute inset-0 size-full object-cover object-[60%_center] sm:object-[center_20%] transition-opacity duration-1100 ease-out ' +
                                (i === current ? 'opacity-100 animate-[hero-drift_14s_ease-out_forwards]' : 'opacity-0')
                            }
                        />
                    )
                })}
                <div
                    className='absolute inset-0'
                    style={{
                        background:
                            'linear-gradient(90deg, oklch(0.09 0 0 / 0.78) 0%, oklch(0.09 0 0 / 0.3) 38%, transparent 62%), ' +
                            'linear-gradient(0deg, var(--background) 0%, oklch(0.09 0 0 / 0.55) 22%, transparent 52%), ' +
                            'linear-gradient(180deg, oklch(0 0 0 / 0.45), transparent 22%)',
                    }}
                />
            </div>

            <Link
                href={`/${type}?id=${active.item.id}`}
                aria-label={`${title}, details`}
                tabIndex={-1}
                className='absolute inset-0 z-1 focus-visible:-outline-offset-4'
                onClick={() => {
                    const img = bgRef.current?.children[current] as HTMLElement | undefined
                    if (img) armSharedElement('media-backdrop', img)
                    rememberOrigin('backdrop', String(active.item.id))
                }}
            />

            <div
                key={current}
                className={
                    'relative z-2 w-full min-[860px]:w-[min(620px,100%)] max-[860px]:max-w-[640px] px-gx pb-5 min-[860px]:pb-18 ' +
                    'pointer-events-none animate-[hero-copy-in_0.7s_var(--ease-out)]'
                }
            >
                <HeroCopy {...active} original={original} />
            </div>

            <div className='relative min-[860px]:absolute z-2 flex items-center gap-1.5 mx-gx mb-16 min-[860px]:m-0 min-[860px]:right-gx min-[860px]:bottom-20'>
                {items.map(({ item }, i) => (
                    <button
                        key={item.id}
                        type='button'
                        onClick={() => go(i)}
                        aria-label={`Show ${item.title ?? item.name}`}
                        aria-current={i === current}
                        className={'group/seg relative h-5 cursor-pointer transition-[width] duration-400 ease-out ' + (i === current ? 'w-9 sm:w-13' : 'w-5 sm:w-7')}
                    >
                        <span className='absolute inset-x-0 top-[9px] h-[3px] rounded-xs bg-white/28 group-hover/seg:bg-white/50' />
                        {i === current && (
                            <span
                                className='absolute left-0 top-[9px] h-[3px] rounded-xs bg-foreground'
                                style={paused ? { width: '100%' } : { animation: `hero-progress ${INTERVAL}ms linear forwards` }}
                                onAnimationEnd={() => go(current + 1)}
                            />
                        )}
                    </button>
                ))}
                <button
                    type='button'
                    onClick={() => setPaused((p) => !p)}
                    aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
                    className='grid place-items-center size-8 ml-auto min-[860px]:ml-2 rounded-full bg-white/10 hover:bg-white/18 cursor-pointer'
                >
                    {paused ? <Play className='size-3.5 fill-current' /> : <Pause className='size-3.5' />}
                </button>
            </div>
        </div>
    )
}
