'use client'

import { useSearchParams } from 'next/navigation'
import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import TitlePage from '@/components/title/titlePage'
import { getDetailsMovie } from '@/utils/tmdbApi'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'

async function renderPage(id: number) {
    const [{ data, error }, ms] = await Promise.all([getDetailsMovie(id), loadMediaState()])
    if (error || !data) throw new Error('Error loading movie')
    return (
        <MediaStateProvider state={ms}>
            <TitlePage item={data} region={ms.settings.region} services={ms.settings.streaming_providers ?? []} original={!!ms.settings.original_title} />
        </MediaStateProvider>
    )
}

export default function Page() {
    const id = Number(useSearchParams().get('id'))
    return useLoad(`movie:${id}`, () => renderPage(id)) ?? <Loading />
}
