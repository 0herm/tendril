'use client'

import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import { getMovieGenres, getTvGenres } from '@/utils/tmdbApi'
import DiscoverBrowser from '@/components/discover/discoverBrowser'
import PageContainer from '@/components/pageContainer'

async function renderDiscoverPage() {
    const [movieGenresResult, tvGenresResult] = await Promise.all([getMovieGenres(), getTvGenres()])
    return (
        <PageContainer>
            <DiscoverBrowser movieGenres={movieGenresResult.data?.genres ?? []} tvGenres={tvGenresResult.data?.genres ?? []} />
        </PageContainer>
    )
}

export default function DiscoverPage() {
    return useLoad('discover', renderDiscoverPage) ?? <Loading />
}
