'use client'

import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import MediaSection, { PairedSection } from '@/components/media/mediaSection'
import HeroCarousel, { type HeroItem } from '@/components/media/heroCarousel'
import { ContinueRail } from '@/components/media/continueCard'
import ComingUp, { comingUp, followedSoon } from '@/components/media/comingUp'
import {
    getTrending, getTrendingDaily,
    getNewMovies, getNewShows,
    getPopularMovies, getPopularShows,
    getTopRatedMovies, getTopRatedShows,
    getUpcomingMovies, getUpcomingShows,
    getThisWeekMovies, getThisWeekShows,
} from '@/utils/tmdbApi'
import { getTrackedShows, getUpNext } from '@/utils/continueWatching'
import { detailsAll, getDetails } from '@/utils/library'
import { getTopPicks } from '@/utils/recommendations'
import { serviceSub } from '@/utils/format'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'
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

async function heroItems(trending: TrendingProps | null): Promise<HeroItem[]> {
    const all = trending?.results ?? []
    const picks = all.filter((i) => i.backdrop_path && i.poster_path && i.overview).slice(0, 6)
    return Promise.all(picks.map(async (item) => ({
        item,
        rank: all.indexOf(item) + 1,
        details: (await getDetails(item.media_type === 'tv' ? 'show' : 'movie', item.id, true)).data,
    })))
}

async function renderHome() {
    const msP = loadMediaState()
    const trendingDaily = getTrendingDaily()
    const tracked = getTrackedShows()
    const topPicksP = msP.then((m) => getTopPicks(m.watched, [...m.watched.map((x) => x.tmdb_id), ...m.list.listedIds]))

    const [
        topPicks,
        ms,
        trackedShows,
        upNext,
        heroSlides,
        watchlistDetails,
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
        followed,
    ] = await Promise.all([
        topPicksP,
        msP,
        tracked,
        tracked.then(getUpNext),
        trendingDaily.then((r) => heroItems(r.data)),
        msP.then((m) => detailsAll(m.list.items)),
        trendingDaily,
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
        followedSoon(),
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

    const services = ms.settings.streaming_providers ?? []
    const region = ms.settings.region
    const soon = comingUp([...trackedShows.map((t) => t.show), ...watchlistDetails], 30, 8, followed)

    return (
        <MediaStateProvider state={ms}>
            <div className='flex flex-col w-full'>
                <h1 className='sr-only'>Tendril home</h1>
                <HeroCarousel items={heroSlides} original={!!ms.settings.original_title} />
                <PageContainer
                    padTop={heroSlides.length === 0}
                    className={`relative flex flex-col gap-sec overflow-hidden ${heroSlides.length > 0 ? '-mt-6' : ''}`}
                >
                    <ContinueRail items={upNext} max={8} />
                    <ComingUp items={soon} />
                    <MediaSection title='Top 10 today' items={trendingDailyResult.data} ranked />
                    {watchlistDetails.length > 0 && (
                        <MediaSection
                            title='Your watchlist'
                            items={watchlistDetails}
                            href='/library/watchlist'
                            sub={(item) => serviceSub(item, services, region)}
                        />
                    )}
                    {topPicks.length > 0 && (
                        <MediaSection title='Picked for you' items={topPicks} href='/for-you' filterable />
                    )}
                    <MediaSection
                        title='New this week'
                        items={[
                            ...(thisWeekMoviesResult.data?.results ?? []),
                            ...(thisWeekShowsResult.data?.results ?? []),
                        ].sort((a, b) => b.popularity - a.popularity)}
                    />
                    <MediaSection title='Trending' items={trendingResult.data} href='/browse?list=trending' filterable />
                    <PairedSection title='Out now' movies={newMoviesResult.data} shows={newShowsResult.data} browse={['movie_now', 'tv_today']} />
                    <PairedSection title='Popular' movies={popularMoviesResult.data} shows={popularShowsResult.data} browse={['movie_popular', 'tv_popular']} />
                    <PairedSection title='Top rated' movies={topRatedMoviesResult.data} shows={topRatedShowsResult.data} browse={['movie_top', 'tv_top']} />
                    <PairedSection title='Coming soon' movies={upcomingMoviesResult.data} shows={upcomingShowsResult.data} browse={['movie_upcoming', 'tv_on_air']} />
                </PageContainer>
            </div>
        </MediaStateProvider>
    )
}

export default function Home() {
    return useLoad('home', renderHome) ?? <Loading />
}
