'use client'

import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import { getAllWatched, getDefaultListState, getUserSettings } from '@/utils/queries'
import { MediaStateProvider } from '@/components/watched/mediaStateContext'
import { getFilteredContinueWatching, progressMap } from '@/utils/continueWatching'
import MediaSection from '@/components/media/mediaSection'
import { getDetailsShow, getDetailsMovie } from '@/utils/tmdbApi'
import { Library } from 'lucide-react'
import Link from 'next/link'
import { SurpriseButton } from '@/components/discover/surpriseButton'

async function fetchDetails(media: { tmdb_id: number; type: MediaType }) {
    if (media.type === 'show') {
        const { data } = await getDetailsShow(media.tmdb_id)
        return data ? { ...data, media_type: 'tv' as const } : null
    }
    const { data } = await getDetailsMovie(media.tmdb_id)
    return data ? { ...data, media_type: 'movie' as const } : null
}

async function renderPage() {
    const [settingsResult, list, { rows: watchedRows, details: watchedResults }, continueWatchingFiltered] = await Promise.all([
        getUserSettings(),
        getDefaultListState().then(async ({ listId, listName, items }) => {
            const results = (await Promise.all(items.map(fetchDetails))).filter(Boolean) as (ShowDetailsProps | MovieDetailsProps)[]
            const candidates = results.map((d) => ({
                id: d.id,
                type: ('title' in d ? 'movie' : 'show') as 'movie' | 'show',
                genre_ids: d.genres?.map((g: { id: number }) => g.id),
                runtime: ('runtime' in d ? d.runtime : (d as ShowDetailsProps).episode_run_time?.[0]) ?? undefined,
            }))
            return { listId, listName, results, candidates }
        }),
        getAllWatched().then(async ({ data }) => ({ rows: data, details: await Promise.all((data ?? []).map(fetchDetails)) })),
        getFilteredContinueWatching(),
    ])

    const hasMedia =
        watchedResults.some(Boolean) ||
        continueWatchingFiltered.length > 0 ||
        list.results.length > 0

    const continueItems = continueWatchingFiltered as (ShowDetailsProps | MovieDetailsProps)[]

    const watchedItems = watchedResults.filter(Boolean) as (ShowDetailsProps | MovieDetailsProps)[]
    const watchedItemIds = watchedItems.map(w => w.id)

    return (
        <MediaStateProvider
            listId={list.listId}
            watchedIds={watchedItemIds}
            listedIds={list.results.map(r => r.id)}
            streamingProviders={settingsResult.data?.streaming_providers ?? []}
            region={settingsResult.data?.region ?? 'GB'}
        >
            <div className='w-full flex flex-col gap-8'>
                <h1 className='sr-only'>Your library</h1>
                {hasMedia ? (
                    <div className='flex flex-col gap-8'>
                        <MediaSection
                            title='Continue Watching'
                            type='show'
                            items={continueItems}
                            progressMap={progressMap(continueWatchingFiltered, watchedRows)}
                            filterable
                        />

                        <MediaSection
                            title='Watched'
                            items={watchedItems}
                            filterable
                        />
                        <MediaSection
                            title={list.listName}
                            items={list.results}
                            filterable
                            action={list.candidates.length > 0 ? <SurpriseButton items={list.candidates} /> : undefined}
                        />
                    </div>
                ) : (
                    <div className='flex flex-col items-center justify-center gap-5 py-24 text-center'>
                        <div className='flex h-16 w-16 items-center justify-center rounded-2xl bg-muted/60'>
                            <Library className='h-7 w-7 text-muted-foreground/40' />
                        </div>
                        <div className='flex flex-col gap-2'>
                            <p className='text-sm font-semibold'>Your library is empty</p>
                            <p className='text-xs text-muted-foreground max-w-xs leading-relaxed'>
                                Browse movies and shows and save them to your lists to see them here.
                            </p>
                        </div>
                        <Link
                            href='/'
                            className={
                                'inline-flex items-center gap-2 h-9 px-5 rounded-xl bg-brand hover:bg-brand-dim ' +
                                'active:bg-brand-dimmer text-primary-foreground text-sm font-medium transition-colors'
                            }
                        >
                            Browse
                        </Link>
                    </div>
                )}
            </div>
        </MediaStateProvider>
    )
}

export default function Page() {
    return useLoad('account', renderPage) ?? <Loading />
}
