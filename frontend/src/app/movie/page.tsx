'use client'

import { useSearchParams } from 'next/navigation'
import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import MediaPage from '@/components/media/mediaPage'
import AmbientStyle from '@/components/media/ambientStyle'
import MediaExtras from '@/components/media/mediaExtras'
import { getDetailsMovie } from '@/utils/tmdbApi'
import { getUserSettings, getAllWatched, getDefaultListState } from '@/utils/queries'
import { MediaStateProvider } from '@/components/watched/mediaStateContext'

async function renderPage(id: number) {
    const { data, error } = await getDetailsMovie(id)

    if (error || !data) throw new Error('Error loading movie')

    const [{ data: settings }, { data: watchedData }, listState] = await Promise.all([
        getUserSettings(),
        getAllWatched(),
        getDefaultListState(),
    ])

    const watchedIdList = (watchedData ?? []).map(w => w.tmdb_id)

    return (
        <MediaStateProvider
            listId={listState.listId}
            watchedIds={watchedIdList}
            listedIds={listState.listedIds}
        >
            <AmbientStyle scope={data.id} path={data.poster_path} />
            <MediaPage
                item={data} media='movie' region={settings?.region} language={settings?.language}
                extras={
                    <MediaExtras
                        id={id} media='movie'
                        collectionId={data.belongs_to_collection?.id}
                        watchedIds={watchedIdList}
                    />
                }
            />
        </MediaStateProvider>
    )
}

export default function Page() {
    const id = Number(useSearchParams().get('id'))
    return useLoad(`movie:${id}`, () => renderPage(id)) ?? <Loading />
}
