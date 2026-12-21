'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import { NotFoundContent } from '@/app/not-found'
import { SortControl, sortItems } from '@/components/discover/sortBar'
import { PageHead, PosterGrid, Toolbar } from '@/components/library/library'
import { getTrending, mediaList, type Sort } from '@/utils/tmdbApi'
import { plural, releaseDate, when } from '@/utils/format'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'

const LISTS: Record<string, { title: string; kind?: 'movie' | 'tv'; endpoint?: string; tz?: boolean }> = {
    trending: { title: 'Trending this week' },
    movie_now: { title: 'In cinemas now', kind: 'movie', endpoint: 'now_playing' },
    movie_popular: { title: 'Popular movies', kind: 'movie', endpoint: 'popular' },
    movie_top: { title: 'Top rated movies', kind: 'movie', endpoint: 'top_rated' },
    movie_upcoming: { title: 'Coming soon', kind: 'movie', endpoint: 'upcoming' },
    tv_today: { title: 'Airing today', kind: 'tv', endpoint: 'airing_today', tz: true },
    tv_popular: { title: 'Popular shows', kind: 'tv', endpoint: 'popular' },
    tv_top: { title: 'Top rated shows', kind: 'tv', endpoint: 'top_rated' },
    tv_on_air: { title: 'On the air this week', kind: 'tv', endpoint: 'on_the_air', tz: true },
}

const year = (i: MediaItemProps) => releaseDate(i).slice(0, 4)

function Browse({ title, items, upcoming }: { title: string; items: MediaItemProps[]; upcoming: boolean }) {
    const [sort, setSort] = useState<Sort>('pop')
    return (
        <>
            <PageHead title={title}><SortControl value={sort} onChange={setSort} /></PageHead>
            <Toolbar>{plural(items.length, 'title')}</Toolbar>
            <PosterGrid
                items={sortItems(items, sort)}
                sub={(i) => upcoming && 'release_date' in i && i.release_date ? when(i.release_date) : year(i)}
            />
        </>
    )
}

async function render(key: string) {
    const list = LISTS[key]
    if (!list) return <NotFoundContent />
    const [ms, ...pages] = await Promise.all([
        loadMediaState(),
        ...[1, 2, 3, 4, 5].map((p) => list.kind ? mediaList(list.kind, list.endpoint!, list.tz, p) : getTrending(p)),
    ])
    const seen = new Set<number>()
    const items = pages.flatMap((p) => p.data?.results ?? []).filter((i) => !seen.has(i.id) && !!seen.add(i.id))
    return (
        <MediaStateProvider state={ms}>
            <Browse title={list.title} items={items} upcoming={key === 'movie_upcoming'} />
        </MediaStateProvider>
    )
}

export default function Page() {
    const key = useSearchParams().get('list') ?? ''
    return useLoad(`browse:${key}`, () => render(key)) ?? <Loading />
}
