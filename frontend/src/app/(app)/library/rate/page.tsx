'use client'

import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import { getAllWatched } from '@/utils/queries'
import { detailsOf } from '@/utils/library'
import { displayTitle, releaseDate } from '@/utils/format'
import { getTopRatedMovies, getTopRatedShows, getTrending } from '@/utils/tmdbApi'
import { PageHead } from '@/components/library/library'
import RateClient, { skipped, type RateItem } from './client'

const toItem = (d: MediaItemProps, type: MediaType, seen: boolean): RateItem => ({
    tmdbId: d.id,
    type,
    seen,
    title: displayTitle(d),
    poster: d.poster_path,
    date: releaseDate(d),
    overview: d.overview ?? '',
    vote: d.vote_average,
})

async function renderPage() {
    const [{ data }, trending, movies, shows] = await Promise.all([getAllWatched(), getTrending(), getTopRatedMovies(), getTopRatedShows()])
    const watched = data ?? []
    const skip = skipped()
    const unrated = watched.filter((w) => w.rating == null && !skip.has(w.tmdb_id)).slice(0, 40)
    const seen = (
        await Promise.all(
            unrated.map(async (w) => {
                const d = await detailsOf(w)
                return d ? toItem(d, w.type, true) : null
            }),
        )
    ).filter((x) => x !== null)

    const known = new Set([...watched.map((w) => w.tmdb_id), ...skip])
    const today = new Date().toISOString().slice(0, 10)
    const popular = [
        ...(trending.data?.results ?? []).map((t) => [t, t.media_type === 'tv' ? 'show' : 'movie'] as const),
        ...(movies.data?.results ?? []).map((t) => [t, 'movie'] as const),
        ...(shows.data?.results ?? []).map((t) => [t, 'show'] as const),
    ]
        .filter(([t]) => !known.has(t.id) && !!known.add(t.id))
        .map(([t, type]) => toItem(t, type, false))
        .filter((t) => t.poster && t.date && t.date <= today)

    return (
        <>
            <PageHead title='Rate'>
                <p className='w-full -mt-1 text-subtle-foreground'>Rate what you’ve seen. Four or five stars steer For you.</p>
            </PageHead>
            <RateClient items={[...seen, ...popular]} />
        </>
    )
}

export default function Page() {
    return useLoad('rate', renderPage) ?? <Loading />
}
