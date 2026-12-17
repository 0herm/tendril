import { request } from './api'
import { getAppSettings } from './settings'

function qs(params: Record<string, string | undefined | null>): string {
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) if (v) p.append(k, v)
    return p.toString()
}

export async function getCountries(): Promise<ApiResult<Country[]>> {
    const { language } = await getAppSettings()
    return getWrapper<Country[]>(`3/configuration/countries?${qs({ language })}`)
}

export async function getLanguages(): Promise<ApiResult<Language[]>> {
    return getWrapper<Language[]>('3/configuration/languages')
}

export async function getTimezones(): Promise<ApiResult<Timezone[]>> {
    return getWrapper<Timezone[]>('3/configuration/timezones')
}

export async function getTrending(): Promise<ApiResult<TrendingProps>> {
    const { language, region } = await getAppSettings()
    return getWrapper<TrendingProps>(`3/trending/all/week?${qs({ language, region })}`)
}

export async function getTrendingDaily(): Promise<ApiResult<TrendingProps>> {
    const { language, region } = await getAppSettings()
    return getWrapper<TrendingProps>(`3/trending/all/day?${qs({ language, region })}`)
}

export const getNewMovies = () => mediaList('movie', 'now_playing')
export const getPopularMovies = () => mediaList('movie', 'popular')
export const getTopRatedMovies = () => mediaList('movie', 'top_rated')
export const getUpcomingMovies = () => mediaList('movie', 'upcoming')

export async function getDetailsMovie(id: number): Promise<ApiResult<MovieDetailsProps>> {
    const { language } = await getAppSettings()
    return getWrapper<MovieDetailsProps>(`3/movie/${id}?${qs({ language, append_to_response: 'watch/providers,videos', include_video_language: videoLanguages(language) })}`)
}

export async function getMovieCollection(id: number): Promise<ApiResult<CollectionProps>> {
    const { language } = await getAppSettings()
    return getWrapper<CollectionProps>(`3/collection/${id}?${qs({ language })}`)
}

export async function getSimilarMovies(id: number): Promise<ApiResult<MediaListProps>> {
    const { language } = await getAppSettings()
    return getWrapper<MediaListProps>(`3/movie/${id}/recommendations?${qs({ language })}`)
}

export const getNewShows = () => mediaList('tv', 'airing_today', true)
export const getPopularShows = () => mediaList('tv', 'popular')
export const getTopRatedShows = () => mediaList('tv', 'top_rated')
export const getUpcomingShows = () => mediaList('tv', 'on_the_air', true)

export const getThisWeekMovies = () => thisWeek('movie')
export const getThisWeekShows = () => thisWeek('tv')

async function thisWeek(kind: 'movie' | 'tv'): Promise<ApiResult<TrendingProps>> {
    const { language, region } = await getAppSettings()
    const fmt = (d: Date) => d.toISOString().slice(0, 10)
    const today = new Date()
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
    const dateField = kind === 'movie' ? 'primary_release_date' : 'first_air_date'
    const query = qs({
        language, region,
        [`${dateField}.gte`]: fmt(weekAgo),
        [`${dateField}.lte`]: fmt(today),
        sort_by: 'popularity.desc',
        'vote_count.gte': '10',
    })
    return taggedList(await getWrapper<TrendingProps>(`3/discover/${kind}?${query}`), kind)
}

export async function getDetailsShow(id: number): Promise<ApiResult<ShowDetailsProps>> {
    const { language } = await getAppSettings()
    return getWrapper<ShowDetailsProps>(`3/tv/${id}?${qs({ language, append_to_response: 'watch/providers,videos', include_video_language: videoLanguages(language) })}`)
}

export async function getSimilarShows(id: number): Promise<ApiResult<MediaListProps>> {
    const { language } = await getAppSettings()
    return getWrapper<MediaListProps>(`3/tv/${id}/recommendations?${qs({ language })}`)
}

export async function getSeasonEpisodes(showId: number, season: number): Promise<ApiResult<SeasonDetails>> {
    const { language } = await getAppSettings()
    return getWrapper<SeasonDetails>(`3/tv/${showId}/season/${season}?${qs({ language })}`)
}

async function getGenresWithFallback(kind: 'movie' | 'tv'): Promise<ApiResult<{ genres: Genre[] }>> {
    const { language } = await getAppSettings()
    const result = await getWrapper<{ genres: Genre[] }>(`3/genre/${kind}/list?${qs({ language })}`)
    if (!result.data?.genres?.some((g) => !g.name)) return result

    const fallback = await getWrapper<{ genres: Genre[] }>(`3/genre/${kind}/list`)
    const fallbackNames = new Map((fallback.data?.genres ?? []).map((g) => [g.id, g.name]))
    return {
        ...result,
        data: {
            genres: result.data.genres.map((g) => (g.name ? g : { ...g, name: fallbackNames.get(g.id) ?? '' })),
        },
    }
}

export async function getMovieGenres(): Promise<ApiResult<{ genres: Genre[] }>> {
    return getGenresWithFallback('movie')
}

export async function getTvGenres(): Promise<ApiResult<{ genres: Genre[] }>> {
    return getGenresWithFallback('tv')
}

export async function discover(kind: 'movie' | 'tv', genreId: number, page = 1): Promise<ApiResult<MediaListProps>> {
    const { language, region, include_adult } = await getAppSettings()
    const adult = include_adult ? 'true' : null
    const params = qs({ language, region, include_adult: adult, sort_by: 'popularity.desc', with_genres: String(genreId), page: String(page) })
    return getWrapper<MediaListProps>(`3/discover/${kind}?${params}`)
}

export async function getWatchProviders(type: 'movie' | 'tv'): Promise<ApiResult<WatchProvider[]>> {
    const { language, region } = await getAppSettings()
    const result = await getWrapper<{ results: WatchProvider[] }>(
        `3/watch/providers/${type}?${qs({ language, watch_region: region })}`
    )
    return { data: result.data?.results ?? null, error: result.error }
}

export async function getSearch(query: string, page = 1): Promise<ApiResult<SearchProps>> {
    const { language, include_adult } = await getAppSettings()
    const adult = include_adult ? 'true' : null
    const url = `3/search/multi?${qs({ query, include_adult: adult, language, page: String(page) })}`
    return getWrapper<SearchProps>(url)
}

async function mediaList(kind: 'movie' | 'tv', endpoint: string, withTimezone = false): Promise<ApiResult<TrendingProps>> {
    const { language, region, timezone } = await getAppSettings()
    const query = qs({ language, region, timezone: withTimezone ? timezone : null })
    return taggedList(await getWrapper<TrendingProps>(`3/${kind}/${endpoint}?${query}`), kind)
}

function taggedList(result: ApiResult<TrendingProps>, media_type: 'movie' | 'tv'): ApiResult<TrendingProps> {
    if (!result.data) return result
    return { ...result, data: { ...result.data, results: result.data.results.map(i => ({ ...i, media_type })) } }
}

function videoLanguages(language: string | undefined) {
    const langCode = language?.split('-')[0]
    return langCode && langCode !== 'en' ? `${langCode},en` : 'en'
}

async function getWrapper<T>(path: string): Promise<ApiResult<T>> {
    try {
        const response = await request(`/api/tmdb/${path}`)
        const body = await response.json()
        if (!response.ok) return { data: null, error: typeof body?.status_message === 'string' ? body.status_message : 'TMDB request failed.' }
        return { data: body as T, error: null }
    } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error!'
        console.error(msg)
        return { data: null, error: msg }
    }
}
