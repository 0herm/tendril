'use client'

import { useLoad } from '@/utils/useLoad'
import LoadMore from '@/components/media/loadMore'
import { getAllWatched, getDefaultListState } from '@/utils/queries'
import { discover } from '@/utils/tmdbApi'
import Loading from '@/app/discover/movies/loading'
import { MediaStateProvider } from '@/components/watched/mediaStateContext'
import BackButton from '@/components/nav/backButton'
type Props = {
    genreId: number
    name?: string
    defaultName: string
    typeLabel: string
    kind: 'movie' | 'tv'
}

async function renderGenrePage({ genreId, name, defaultName, typeLabel, kind }: Props) {
    const [{ data }, { data: watchedData }, listState] = await Promise.all([
        discover(kind, genreId),
        getAllWatched(),
        getDefaultListState(),
    ])
    const results = data?.results ?? []
    const totalPages = data?.total_pages ?? 1
    const fetchMore = async (page: number) => (await discover(kind, genreId, page)).data?.results ?? []

    return (
        <MediaStateProvider
            listId={listState.listId}
            watchedIds={(watchedData ?? []).map(w => w.tmdb_id)}
            listedIds={listState.listedIds}
        >
            <div className='w-full flex flex-col gap-6'>
                <div className='flex items-center gap-3'>
                    <BackButton className='max-sm:hidden' fallback='/discover' />
                    <div className='flex flex-col gap-0.5 min-w-0'>
                        <h1 className='display text-2xl sm:text-3xl leading-tight truncate'>{name ?? defaultName}</h1>
                        <p className='text-[11px] text-muted-foreground'>{typeLabel}</p>
                    </div>
                </div>
                <LoadMore initialItems={results} totalPages={totalPages} fetchMore={fetchMore} />
            </div>
        </MediaStateProvider>
    )
}

export default function GenrePage(props: Props) {
    return useLoad(`genre:${props.typeLabel}:${props.genreId}`, () => renderGenrePage(props)) ?? <Loading />
}
