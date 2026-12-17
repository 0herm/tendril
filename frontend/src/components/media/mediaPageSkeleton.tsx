'use client'

import Image from 'next/image'
import config from '@config'
import { Star, Bookmark, Check, Eye } from 'lucide-react'
import { useState } from 'react'
import { SkeletonHeading } from '@/components/media/sectionHeading'
import ExpandableText from '@/components/media/expandableText'
import { Button } from '@/ui/button'

export const HERO_ROW =
    'max-w-6xl mx-auto flex flex-col items-center text-center sm:flex-row sm:items-end sm:text-left gap-6 sm:gap-8 ' +
    'pb-8 sm:pb-12 pt-[calc(3.5rem_+_env(safe-area-inset-top,0px)_+_1.5rem)] sm:pt-0'
export const HERO_TITLE = 'display leading-[1.05] text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.7)] wrap-break-word line-clamp-2 sm:line-clamp-none'
export const HERO_TITLE_SIZE = { fontSize: 'clamp(2rem, 6vw, 3.75rem)' }

type Hero = {
    poster: string
    backdrop: string
    title: string
    originalTitle?: string
    type: 'movie' | 'show'
    rating: string | null
    year: string
    tagline?: string
    overview: string
    inList?: boolean
    watched?: boolean
}

function readHero(): Hero | null {
    if (typeof window === 'undefined') return null
    try {
        return JSON.parse(sessionStorage.getItem('vt-hero') ?? 'null') as Hero | null
    } catch {
        return null
    }
}

export function MediaPageSkeleton({ isShow = false }: { isShow?: boolean }) {
    const [hero] = useState(readHero)

    return (
        <div className='relative w-full flex flex-col'>

            {/* Hero */}
            <div data-full-bleed className='relative w-full flex flex-col justify-end overflow-hidden min-h-[60vh] sm:min-h-[min(72vh,43.75rem)]'>
                <div className='absolute inset-0'>
                    {hero?.backdrop ? (
                        <Image
                            src={`https://image.tmdb.org/t/p/w780${hero.backdrop}`}
                            alt='' fill priority
                            className='object-cover opacity-40 sm:opacity-60 sm:blur-sm'
                            style={{ objectPosition: 'center 25%' }}
                        />
                    ) : (
                        <div className='absolute inset-0 bg-muted/30' />
                    )}
                    <div className='absolute inset-0 bg-linear-to-t from-background from-[2%] via-background/45 via-[45%] to-background/15' />
                    <div className='absolute inset-0 bg-linear-to-r from-background/55 via-background/15 to-transparent hidden sm:block' />
                </div>

                <div className='relative z-10 w-full px-5 sm:px-6'>
                    <div
                        className={HERO_ROW}
                    >
                        <div
                            className='relative w-44 sm:w-36 md:w-44 aspect-[2/3] rounded-2xl overflow-hidden bg-muted shrink-0 shadow-float ring-1 ring-white/15'
                            style={{ viewTransitionName: 'active-poster' } as React.CSSProperties}
                        >
                            {hero?.poster ? (
                                <Image
                                    src={`${config.url.POSTER_URL}${hero.poster}`}
                                    alt='' fill priority className='object-cover'
                                />
                            ) : (
                                <span className='block h-full w-full animate-pulse' />
                            )}
                        </div>

                        <div className='flex flex-col items-center sm:items-start gap-3.5 flex-1 min-w-0 w-full'>
                            {hero ? (
                                <>
                                    <div className='flex flex-col gap-1.5'>
                                        <h1
                                            className={HERO_TITLE}
                                            style={HERO_TITLE_SIZE}
                                        >
                                            {hero.title}
                                        </h1>
                                        {hero.originalTitle && <p className='text-sm text-white/55'>{hero.originalTitle}</p>}
                                    </div>
                                    <p className='flex items-center justify-center sm:justify-start gap-1.5 text-[13px] text-white/65 tabular-nums'>
                                        {hero.year && <span>{hero.year}</span>}
                                        <span className='inline-block h-3 w-28 bg-white/15 animate-pulse rounded' />
                                        {hero.rating && (
                                            <span className='inline-flex items-center gap-1 text-white/85'>
                                                <span className='text-white/30'>·</span>
                                                <Star className='h-3 w-3 fill-yellow-400 stroke-none' />
                                                {hero.rating}
                                            </span>
                                        )}
                                    </p>
                                    {hero.tagline && <p className='hidden sm:block text-sm italic text-white/55 leading-snug line-clamp-1'>&ldquo;{hero.tagline}&rdquo;</p>}
                                </>
                            ) : (
                                <>
                                    <div className='h-10 sm:h-14 w-3/4 max-w-md bg-white/15 animate-pulse rounded-lg' />
                                    <div className='h-3 w-48 bg-white/12 animate-pulse rounded' />
                                </>
                            )}
                            <div className='flex flex-wrap justify-center sm:justify-start gap-2 pt-1'>
                                {hero?.inList !== undefined ? (
                                    <>
                                        <Button variant={hero.inList ? 'default' : 'glass'} size='pill'>
                                            <Bookmark className={`size-4${hero.inList ? ' fill-current' : ''}`} />{hero.inList ? 'Saved' : 'Save'}
                                        </Button>
                                        <Button variant={hero.watched ? 'default' : 'glass'} size='pill'>
                                            {hero.watched
                                                ? <><Check className='size-4' />Watched</>
                                                : <><Eye className='size-4' />{hero.type === 'movie' ? 'Mark watched' : 'Seasons'}</>}
                                        </Button>
                                        <div className='h-11 sm:h-10 w-28 rounded-full bg-white/10 animate-pulse' />
                                        <div className='h-11 sm:h-10 w-24 rounded-full bg-white/10 animate-pulse' />
                                    </>
                                ) : (
                                    <>
                                        <div className='h-11 sm:h-10 w-24 rounded-full bg-white/10 animate-pulse' />
                                        <div className='h-11 sm:h-10 w-24 rounded-full bg-white/10 animate-pulse' />
                                        <div className='h-11 sm:h-10 w-28 rounded-full bg-white/10 animate-pulse' />
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className='w-full px-5 sm:px-6'>
                <div className='max-w-6xl mx-auto flex flex-col gap-10 pt-10'>

                    {/* Overview */}
                    <div className='flex flex-col gap-3'>
                        <SkeletonHeading width='w-28' />
                        {hero?.overview ? (
                            <ExpandableText text={hero.overview} />
                        ) : (
                            <div className='flex flex-col gap-2.5'>
                                <div className='h-3.5 w-full max-w-3xl bg-muted animate-pulse rounded' />
                                <div className='h-3.5 w-5/6 max-w-2xl bg-muted animate-pulse rounded' />
                                <div className='h-3.5 w-3/4 max-w-xl bg-muted animate-pulse rounded' />
                            </div>
                        )}
                    </div>

                    {/* Where to Watch */}
                    <div className='flex flex-col gap-4'>
                        <SkeletonHeading width='w-40' />
                        <div className='flex flex-col gap-3'>
                            <div className='h-2 w-12 bg-muted/50 animate-pulse rounded' />
                            <div className='flex gap-3'>
                                {[1, 2, 3, 4].map((i) => (
                                    <div key={i} className='flex flex-col items-center gap-2 shrink-0'>
                                        <div className='w-13 h-13 rounded-2xl bg-muted animate-pulse' />
                                        <div className='h-2 w-10 bg-muted animate-pulse rounded' />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Seasons (shows only) */}
                    {isShow && (
                        <div className='flex flex-col gap-3'>
                            <SkeletonHeading width='w-24' />
                            <div className='flex gap-3 overflow-hidden'>
                                {[1, 2, 3, 4, 5].map((i) => (
                                    <div key={i} className='flex-none w-28 sm:w-32 bg-surface-1 border border-border rounded-xl overflow-hidden shrink-0'>
                                        <div className='aspect-[2/3] w-full bg-muted animate-pulse' />
                                        <div className='p-2.5 flex flex-col gap-1'>
                                            <div className='h-3 w-16 bg-muted animate-pulse rounded' />
                                            <div className='h-2.5 w-12 bg-muted/70 animate-pulse rounded' />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Details */}
                    <div className='flex flex-col gap-4'>
                        <SkeletonHeading width='w-24' />
                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-x-10'>
                            {[0, 1].map((col) => (
                                <div key={col} className='flex flex-col divide-y divide-border/60'>
                                    {Array.from({ length: isShow ? 5 : 4 }, (_, i) => (
                                        <div key={i} className='flex justify-between items-center py-3'>
                                            <div className='h-3 w-16 bg-muted animate-pulse rounded' />
                                            <div className='h-3 w-24 bg-muted animate-pulse rounded' />
                                        </div>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* More Like This */}
                    <div className='flex flex-col gap-3'>
                        <SkeletonHeading width='w-40' />
                        <div className='flex gap-3 overflow-hidden'>
                            {[1, 2, 3, 4, 5, 6].map((i) => (
                                <div
                                    key={i}
                                    className='w-[clamp(7.5rem,20vw,11rem)] shrink-0 aspect-[2/3] rounded-xl bg-muted animate-pulse'
                                    style={{ animationDelay: `${i * 50}ms` }}
                                />
                            ))}
                        </div>
                    </div>

                </div>
            </div>
        </div>
    )
}
