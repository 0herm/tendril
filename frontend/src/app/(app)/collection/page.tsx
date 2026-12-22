'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Check, Plus } from 'lucide-react'
import { Button } from '@/ui/button'
import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import { getMovieCollection } from '@/utils/tmdbApi'
import { getFollowed, setFollow } from '@/utils/queries'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'
import { HeroBackground } from '@/components/title/titlePage'
import SectionHeading from '@/components/media/sectionHeading'
import { Empty, PosterGrid } from '@/components/library/library'
import { plural } from '@/utils/format'

function FollowButton({ id, name, initial }: { id: number; name: string; initial: boolean }) {
    const [on, setOn] = useState(initial)
    async function toggle() {
        setOn(!on)
        const { error } = await setFollow(id, name, !on)
        if (error) setOn(on)
    }
    return (
        <Button variant={on ? 'glass' : 'default'} onClick={toggle} aria-pressed={on} className='mt-5 sm:mt-6'>
            {on ? <Check className='size-[18px]' /> : <Plus className='size-[18px]' />}
            {on ? 'Following' : 'Follow collection'}
        </Button>
    )
}

async function renderPage(id: number) {
    const [{ data: c }, ms, { data: followed }] = await Promise.all([getMovieCollection(id), loadMediaState(), getFollowed()])
    if (!c)
        return (
            <div className='px-gx pt-[calc(var(--spacing-hh)+1.25rem)]'>
                <Empty cta={{ href: '/', label: 'Go home' }}>That collection isn’t on TMDB.</Empty>
            </div>
        )

    const watchedIds = new Set(ms.watched.map((w) => w.tmdb_id))
    const parts = [...c.parts].sort((a, b) => (a.release_date || '9999').localeCompare(b.release_date || '9999'))
    const years = parts.map((p) => p.release_date?.slice(0, 4)).filter(Boolean)
    const seen = parts.filter((p) => watchedIds.has(p.id)).length

    return (
        <MediaStateProvider state={ms}>
            <div data-full-bleed className='relative flex items-end sm:min-h-[min(640px,70vh)]'>
                <HeroBackground id={c.id} backdrop={c.backdrop_path} poster={c.poster_path} />
                <div className='relative max-w-[640px] px-gx pb-6 sm:pb-10 pt-[calc(var(--spacing-hh)+190px)] sm:pt-[calc(var(--spacing-hh)+48px)]'>
                    <p className='label text-subtle-foreground mb-3.5'>Collection</p>
                    <h1 className='mb-3.5 sm:mb-5 display text-4xl sm:text-6xl leading-[0.98] tracking-[-0.035em] wrap-anywhere'>{c.name}</h1>
                    <div className='flex flex-wrap items-center gap-x-2.5 text-sm sm:text-[15px] text-subtle-foreground'>
                        <span>{plural(parts.length, 'movie')}</span>
                        {years.length > 0 && (
                            <>
                                <span className='text-white/30'>·</span>
                                <span>
                                    {years[0]}–{years.at(-1)}
                                </span>
                            </>
                        )}
                        <span className='text-white/30'>·</span>
                        <span>
                            {seen} of {parts.length} watched
                        </span>
                    </div>
                    {c.overview && <p className='mt-4.5 max-w-[58ch] text-[15px] sm:text-base leading-relaxed text-subtle-foreground'>{c.overview}</p>}
                    <FollowButton id={c.id} name={c.name} initial={!!followed?.some((f) => f.id === c.id)} />
                </div>
            </div>
            <section className='flex flex-col gap-3.5 sm:gap-4.5 px-gx mt-sec sm:mt-8'>
                <SectionHeading>In release order</SectionHeading>
                <PosterGrid items={parts} sub={(p) => ('release_date' in p ? p.release_date?.slice(0, 4) : '') || 'TBA'} />
            </section>
        </MediaStateProvider>
    )
}

export default function Page() {
    const id = Number(useSearchParams().get('id'))
    return useLoad(`collection:${id}`, () => renderPage(id)) ?? <Loading />
}
