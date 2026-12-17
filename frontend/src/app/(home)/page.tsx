'use client'

import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import MediaSection, { PairedSection } from '@/components/media/mediaSection'
import HeroCarousel from '@/components/media/heroCarousel'
import {
    getTrending, getTrendingDaily,
    getNewMovies, getNewShows,
    getPopularMovies, getPopularShows,
    getTopRatedMovies, getTopRatedShows,
    getUpcomingMovies, getUpcomingShows,
    getThisWeekMovies, getThisWeekShows,
    getDetailsShow, getDetailsMovie,
} from '@/utils/tmdbApi'
import { getFilteredContinueWatching, progressMap } from '@/utils/continueWatching'
import { getAllWatched, getDefaultListState, getUserSettings } from '@/utils/queries'
import { getTopPicks } from '@/utils/recommendations'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { MediaStateProvider } from '@/components/watched/mediaStateContext'
import PageContainer from '@/components/pageContainer'

function SetupError({ reason }: { reason: string }) {
    return (
        <PageContainer className='flex flex-col items-center justify-center gap-3 py-16 text-center'>
            <p className='text-sm font-medium'>Setup required</p>
            <p className='text-xs text-destructive bg-destructive/10 rounded-lg px-3 py-1.5 max-w-sm'>{reason}</p>
            <p className='text-xs text-muted-foreground'>Set <code>TMDB_ACCESS_TOKEN</code> in your environment and restart.</p>
        </PageContainer>
    )
}

async function fetchDetail(item: { tmdb_id: number; type: 'movie' | 'show' }) {
    if (item.type === 'show') {
        const { data } = await getDetailsShow(item.tmdb_id)
        return data ? { ...data, media_type: 'tv' as const } : null
    }
    const { data } = await getDetailsMovie(item.tmdb_id)
    return data ? { ...data, media_type: 'movie' as const } : null
}

async function renderHome() {
    const listState = getDefaultListState()
    const watched = getAllWatched()
    const topPicksP = Promise.all([watched, listState]).then(([w, l]) =>
        getTopPicks(w.data ?? [], [...(w.data ?? []).map(x => x.tmdb_id), ...l.listedIds]))

    const [
        topPicks,
        settingsResult,
        cwItems,
        watchlistResult,
        watchedResult,
        trendingDailyResult,
        trendingResult,
        newMoviesResult,
        newShowsResult,
        popularMoviesResult,
        popularShowsResult,
        topRatedMoviesResult,
        topRatedShowsResult,
        upcomingMoviesResult,
        upcomingShowsResult,
        thisWeekMoviesResult,
        thisWeekShowsResult,
    ] = await Promise.all([
        topPicksP,
        getUserSettings(),
        getFilteredContinueWatching(),
        listState.then(async ({ listId, listedIds, items }) => ({
            listId,
            listedIds,
            details: (await Promise.all(items.map(fetchDetail))).filter(Boolean) as (ShowDetailsProps | MovieDetailsProps)[],
        })),
        watched,
        getTrendingDaily(),
        getTrending(),
        getNewMovies(),
        getNewShows(),
        getPopularMovies(),
        getPopularShows(),
        getTopRatedMovies(),
        getTopRatedShows(),
        getUpcomingMovies(),
        getUpcomingShows(),
        getThisWeekMovies(),
        getThisWeekShows(),
    ])

    const results = [
        trendingDailyResult, trendingResult, newMoviesResult, newShowsResult,
        popularMoviesResult, popularShowsResult,
        topRatedMoviesResult, topRatedShowsResult,
        upcomingMoviesResult, upcomingShowsResult,
        thisWeekMoviesResult, thisWeekShowsResult,
    ]
    const hasContent = results.some((r) => (r.data as MediaListProps | null)?.results?.length)

    if (!hasContent) {
        const tmdbError = results.find((r) => r.error)?.error
        const isInvalidKey = tmdbError?.includes('Invalid API key')
        if (isInvalidKey) return <SetupError reason='Invalid TMDB API key. Check your TMDB_ACCESS_TOKEN.' />
        return (
            <PageContainer className='flex flex-col items-center justify-center gap-2 py-16 text-center'>
                <p className='text-sm text-muted-foreground'>No content available.</p>
                {tmdbError && (
                    <p className='text-xs text-destructive bg-destructive/10 rounded-lg px-3 py-1.5 max-w-sm'>{tmdbError}</p>
                )}
            </PageContainer>
        )
    }

    const heroSlides = (trendingDailyResult.data?.results ?? []).filter(i => i.backdrop_path && i.poster_path).slice(0, 7)

    const cwProgress = progressMap(cwItems, watchedResult.data)


    const seeAllForYou = (
        <Link
            href='/account/for-you'
            className='pressable flex items-center gap-0.5 h-9 -mr-1 px-1 text-sm font-medium text-brand hover:text-brand-dim'
        >
            See all
            <ChevronRight className='h-4 w-4' />
        </Link>
    )

    return (
        <MediaStateProvider
            listId={watchlistResult.listId}
            watchedIds={(watchedResult.data ?? []).map(w => w.tmdb_id)}
            listedIds={watchlistResult.listedIds}
            streamingProviders={settingsResult.data?.streaming_providers ?? []}
            region={settingsResult.data?.region ?? 'GB'}
        >
            <div className='flex flex-col w-full'>
                <h1 className='sr-only'>Tendril home</h1>
                {heroSlides.length > 0 && (
                    <HeroCarousel items={heroSlides} />
                )}
                <PageContainer
                    padTop={heroSlides.length === 0}
                    className={`flex flex-col gap-10 overflow-hidden ${heroSlides.length > 0 ? 'pt-4' : ''}`}
                >
                    {cwItems.length > 0 && (
                        <MediaSection title='Continue Watching' items={cwItems} type='show' progressMap={cwProgress} filterable />
                    )}
                    <MediaSection title='Top 10 Today' items={trendingDailyResult.data} ranked />
                    {topPicks.length > 0 && (
                        <MediaSection title='For You' items={topPicks} action={seeAllForYou} filterable />
                    )}
                    {watchlistResult.details.length > 0 && (
                        <MediaSection title='Want to Watch' items={watchlistResult.details} filterable />
                    )}
                    <MediaSection
                        title='New This Week'
                        items={[
                            ...(thisWeekMoviesResult.data?.results ?? []),
                            ...(thisWeekShowsResult.data?.results ?? []),
                        ].sort((a, b) => b.popularity - a.popularity)}
                    />
                    <MediaSection title='Trending' items={trendingResult.data} />
                    <PairedSection title='Out Now' movies={newMoviesResult.data} shows={newShowsResult.data} />
                    <PairedSection title='Popular' movies={popularMoviesResult.data} shows={popularShowsResult.data} />
                    <PairedSection title='Top Rated' movies={topRatedMoviesResult.data} shows={topRatedShowsResult.data} />
                    <PairedSection title='Coming Soon' movies={upcomingMoviesResult.data} shows={upcomingShowsResult.data} />
                </PageContainer>
            </div>
        </MediaStateProvider>
    )
}

export default function Home() {
    return useLoad('home', renderHome) ?? <Loading />
}
