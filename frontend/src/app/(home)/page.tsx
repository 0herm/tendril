'use client'

import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import MediaSection from '@/components/media/mediaSection'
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
import { getFilteredContinueWatching } from '@/utils/continueWatching'
import { getAllWatched, getDefaultListState, getUserSettings } from '@/utils/queries'
import { getTopPicks } from '@/utils/recommendations'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { MediaStateProvider } from '@/components/watched/mediaStateContext'
import PageContainer from '@/components/pageContainer'
import { getAmbientColor } from '@/utils/ambient'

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
    const [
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
        getUserSettings(),
        getFilteredContinueWatching(),
        getDefaultListState().then(async ({ listId, listedIds, items }) => ({
            listId,
            listedIds,
            details: (await Promise.all(items.map(fetchDetail))).filter(Boolean) as (ShowDetailsProps | MovieDetailsProps)[],
        })),
        getAllWatched(),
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

    const heroSlides = (trendingDailyResult.data?.results ?? []).filter(i => i.backdrop_path).slice(0, 7)
    const heroAmbient: Record<number, string> = {}
    await Promise.all(heroSlides.map(async (slide) => {
        const color = await getAmbientColor(slide.poster_path)
        if (color) heroAmbient[slide.id] = color
    }))

    const progressMap = new Map<number, number>()
    for (const show of cwItems) {
        const watched = watchedResult.data?.find(w => w.tmdb_id === show.id)
        if (!watched) continue
        const today = new Date()
        const lastEp = show.last_episode_to_air
        const airedSeasons = show.seasons.filter(s =>
            s.season_number > 0 && s.episode_count > 0 &&
            !!s.air_date && new Date(s.air_date) <= today
        )
        let totalAired = 0
        for (const s of airedSeasons) {
            totalAired += lastEp?.season_number === s.season_number
                ? lastEp.episode_number
                : s.episode_count
        }
        if (!totalAired) continue
        let watchedEps = 0
        const watchedSeasons = watched.watched_seasons ?? []
        const episodeCounts = watched.episode_counts ?? []
        for (const season of airedSeasons) {
            const idx = watchedSeasons.indexOf(season.season_number)
            if (idx === -1) continue
            const count = episodeCounts[idx]
            const airedInSeason = lastEp?.season_number === season.season_number
                ? lastEp.episode_number
                : season.episode_count
            watchedEps += count != null ? count : airedInSeason
        }
        progressMap.set(show.id, Math.min(watchedEps / totalAired, 0.97))
    }

    const topPicks = await getTopPicks(
        watchedResult.data ?? [],
        [...(watchedResult.data ?? []).map(w => w.tmdb_id), ...watchlistResult.listedIds],
    )

    const seeAllForYou = (
        <Link
            href='/for-you'
            className='flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors'
        >
            See all
            <ArrowRight className='h-3 w-3' />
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
                {heroSlides.length > 0 && (
                    <HeroCarousel items={heroSlides} ambient={heroAmbient} />
                )}
                <PageContainer
                    padTop={heroSlides.length === 0}
                    className={`flex flex-col gap-8 overflow-hidden ${heroSlides.length > 0 ? 'pt-6' : ''}`}
                >
                    {/* For you */}
                    <MediaSection title='Top 10 Right Now' items={trendingDailyResult.data} ranked />
                    {topPicks.length > 0 && (
                        <MediaSection title='For You' items={topPicks} action={seeAllForYou} filterable />
                    )}
                    {cwItems.length > 0 && (
                        <MediaSection title='Continue Watching' items={cwItems} type='show' progressMap={progressMap} filterable />
                    )}
                    {watchlistResult.details.length > 0 && (
                        <MediaSection title='Want to Watch' items={watchlistResult.details} filterable />
                    )}

                    {/* What's new */}
                    <div className='flex flex-col gap-8'>
                        <div className='-mx-5 sm:-mx-6 h-px bg-white/[0.05]' />
                        <MediaSection
                            title='New This Week'
                            items={[
                                ...(thisWeekMoviesResult.data?.results ?? []),
                                ...(thisWeekShowsResult.data?.results ?? []),
                            ].sort((a, b) => b.popularity - a.popularity)}
                        />
                        <MediaSection title='Trending' items={trendingResult.data} />
                    </div>

                    {/* Browse */}
                    <div className='flex flex-col gap-8'>
                        <div className='-mx-5 sm:-mx-6 h-px bg-white/[0.05]' />
                        <MediaSection title='New Movies'       items={newMoviesResult.data}      type='movie' />
                        <MediaSection title='New Shows'        items={newShowsResult.data}       type='show' />
                        <MediaSection title='Popular Movies'   items={popularMoviesResult.data}  type='movie' />
                        <MediaSection title='Popular Shows'    items={popularShowsResult.data}   type='show' />
                        <MediaSection title='Top Rated Movies' items={topRatedMoviesResult.data} type='movie' />
                        <MediaSection title='Top Rated Shows'  items={topRatedShowsResult.data}  type='show' />
                        <MediaSection title='Upcoming Movies'  items={upcomingMoviesResult.data} type='movie' />
                        <MediaSection title='Upcoming Shows'   items={upcomingShowsResult.data}  type='show' />
                    </div>
                </PageContainer>
            </div>
        </MediaStateProvider>
    )
}

export default function Home() {
    return useLoad('home', renderHome) ?? <Loading />
}
