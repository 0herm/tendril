'use client'

import { useSearchParams } from 'next/navigation'
import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import MediaPage from '@/components/media/mediaPage'
import AmbientStyle from '@/components/media/ambientStyle'
import MediaExtras from '@/components/media/mediaExtras'
import { getDetailsShow } from '@/utils/tmdbApi'
import { getUserSettings, getAllWatched, getDefaultListState } from '@/utils/queries'
import { MediaStateProvider } from '@/components/watched/mediaStateContext'

async function renderPage(id: number) {
    const [{ data, error }, { data: settings }, { data: watchedData }, listState] = await Promise.all([
        getDetailsShow(id),
        getUserSettings(),
        getAllWatched(),
        getDefaultListState(),
    ])

    if (error || !data) throw new Error('Error loading TV show')

    const watchedIdList = (watchedData ?? []).map(w => w.tmdb_id)

    return (
        <MediaStateProvider
            listId={listState.listId}
            watchedIds={watchedIdList}
            listedIds={listState.listedIds}
        >
            <AmbientStyle scope={data.id} path={data.poster_path} />
            <MediaPage
                item={data} media='show' region={settings?.region} language={settings?.language}
                extras={
                    <MediaExtras id={id} media='show' watchedIds={watchedIdList} />
                }
            />
        </MediaStateProvider>
    )
}

export default function Page() {
    const id = Number(useSearchParams().get('id'))
    return useLoad(`show:${id}`, () => renderPage(id)) ?? <Loading />
}
