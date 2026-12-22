'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import { useLoad } from '@/utils/useLoad'
import LoadMore from '@/components/media/loadMore'
import { ServicesToggle } from '@/components/media/mediaSection'
import { SortControl } from '@/components/discover/sortBar'
import { GridSkeleton, PageHead } from '@/components/library/library'
import { discover, getMovieGenres, getTvGenres, type Sort } from '@/utils/tmdbApi'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'

type Props = { genreId: number; name?: string; kind: 'movie' | 'tv' }

function Genre({ genreId, name, kind, hasServices }: Props & { name: string; hasServices: boolean }) {
    const [sort, setSort] = useState<Sort>('pop')
    const [mine, setMine] = useState(false)
    const fetchPage = useCallback(async (page: number) => (await discover(kind, genreId, page, sort, mine)).data, [kind, genreId, sort, mine])
    return (
        <>
            <PageHead title={name}>
                {hasServices && <ServicesToggle on={mine} onChange={setMine} />}
                <SortControl value={sort} onChange={setSort} />
            </PageHead>
            <LoadMore
                key={`${sort}:${mine}`}
                fetchPage={fetchPage}
                noun={kind === 'movie' ? 'movie' : 'show'}
                empty={
                    mine ? (
                        <>
                            None of these are on your services.{' '}
                            <Link href='/library/streaming' className='underline'>
                                Change services
                            </Link>
                        </>
                    ) : (
                        'Nothing here yet.'
                    )
                }
            />
        </>
    )
}

async function render({ genreId, name, kind }: Props) {
    const [ms, genres] = await Promise.all([loadMediaState(), name ? null : kind === 'movie' ? getMovieGenres() : getTvGenres()])
    const title = name ?? genres?.data?.genres.find((g) => g.id === genreId)?.name ?? (kind === 'movie' ? 'Movies' : 'Shows')
    return (
        <MediaStateProvider state={ms}>
            <Genre genreId={genreId} name={title} kind={kind} hasServices={!!ms.settings.streaming_providers?.length} />
        </MediaStateProvider>
    )
}

export default function GenrePage(props: Props) {
    return useLoad(`genre:${props.kind}:${props.genreId}`, () => render(props)) ?? <GridSkeleton title={props.name ?? ''} />
}
