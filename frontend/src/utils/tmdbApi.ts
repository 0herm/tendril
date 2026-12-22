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

export async function getTrending(page = 1): Promise<ApiResult<TrendingProps>> {
    const { language, region } = await getAppSettings()
    return getWrapper<TrendingProps>(`3/trending/all/week?${qs({ language, region, page: String(page) })}`)
}

export async function getTrendingDaily(): Promise<ApiResult<TrendingProps>> {
    const { language, region } = await getAppSettings()
    return getWrapper<TrendingProps>(`3/trending/all/day?${qs({ language, region })}`)
}

export const getNewMovies = () => mediaList('movie', 'now_playing')
export const getPopularMovies = () => mediaList('movie', 'popular')
export const getTopRatedMovies = () => mediaList('movie', 'top_rated')
export const getUpcomingMovies = () => mediaList('movie', 'upcoming')

export async function getDetailsMovie(id: number, full = true): Promise<ApiResult<MovieDetailsProps>> {
    const { language } = await getAppSettings()
    return getWrapper<MovieDetailsProps>(`3/movie/${id}?${detailQuery(language, 'release_dates', full)}`)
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
        language,
        region,
        [`${dateField}.gte`]: fmt(weekAgo),
        [`${dateField}.lte`]: fmt(today),
        sort_by: 'popularity.desc',
        'vote_count.gte': '10',
    })
    return taggedList(await getWrapper<TrendingProps>(`3/discover/${kind}?${query}`), kind)
}

export async function getDetailsShow(id: number, full = true): Promise<ApiResult<ShowDetailsProps>> {
    const { language } = await getAppSettings()
    return getWrapper<ShowDetailsProps>(`3/tv/${id}?${detailQuery(language, 'content_ratings', full)}`)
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

export type Sort = 'pop' | 'rating' | 'new' | 'az'

export async function discover(kind: 'movie' | 'tv', genreId: number, page = 1, sort: Sort = 'pop', mine = false): Promise<ApiResult<MediaListProps>> {
    const { language, region, include_adult, streaming_providers } = await getAppSettings()
    const adult = include_adult ? 'true' : null
    const date = kind === 'movie' ? 'primary_release_date' : 'first_air_date'
    const order = {
        pop: { sort_by: 'popularity.desc' },
        rating: { sort_by: 'vote_average.desc', 'vote_count.gte': '300' },
        new: { sort_by: `${date}.desc`, [`${date}.lte`]: new Date().toISOString().slice(0, 10), 'vote_count.gte': '20' },
        az: { sort_by: kind === 'movie' ? 'title.asc' : 'name.asc', 'vote_count.gte': '100' },
    }[sort]
    const services = mine && streaming_providers?.length ? { with_watch_providers: streaming_providers.join('|'), watch_region: region } : {}
    const params = qs({ language, region, include_adult: adult, ...order, ...services, with_genres: String(genreId), page: String(page) })
    return getWrapper<MediaListProps>(`3/discover/${kind}?${params}`)
}

export async function getWatchProviders(type: 'movie' | 'tv'): Promise<ApiResult<WatchProvider[]>> {
    const { language, region } = await getAppSettings()
    const result = await getWrapper<{ results: WatchProvider[] }>(`3/watch/providers/${type}?${qs({ language, watch_region: region })}`)
    return { data: result.data?.results ?? null, error: result.error }
}

export async function getSearch(query: string, page = 1): Promise<ApiResult<SearchProps>> {
    const { language, include_adult } = await getAppSettings()
    const adult = include_adult ? 'true' : null
    const url = `3/search/multi?${qs({ query, include_adult: adult, language, page: String(page) })}`
    const res = await getWrapper<SearchProps>(url)
    if (res.data) res.data.results = res.data.results.filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    return res
}

export async function mediaList(kind: 'movie' | 'tv', endpoint: string, withTimezone = false, page = 1): Promise<ApiResult<TrendingProps>> {
    const { language, region, timezone } = await getAppSettings()
    const query = qs({ language, region, timezone: withTimezone ? timezone : null, page: String(page) })
    return taggedList(await getWrapper<TrendingProps>(`3/${kind}/${endpoint}?${query}`), kind)
}

function taggedList(result: ApiResult<TrendingProps>, media_type: 'movie' | 'tv'): ApiResult<TrendingProps> {
    if (!result.data) return result
    return { ...result, data: { ...result.data, results: result.data.results.map((i) => ({ ...i, media_type })) } }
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

function detailQuery(language: string | undefined, ratings: 'release_dates' | 'content_ratings', full: boolean) {
    if (!full) return qs({ language, append_to_response: 'watch/providers' })
    const langs = videoLanguages(language)
    const append = `watch/providers,videos,images,credits,${ratings}`
    return qs({ language, append_to_response: append, include_video_language: langs, include_image_language: `${langs},null` })
}

export async function getSurprisePool(kind: 'movie' | 'tv', page: number): Promise<ApiResult<MediaListProps>> {
    const { language, region, streaming_providers } = await getAppSettings()
    const services = streaming_providers ?? []
    const params = qs({
        language,
        region,
        page: String(page),
        sort_by: 'popularity.desc',
        'vote_average.gte': '6.8',
        'vote_count.gte': '300',
        [kind === 'movie' ? 'primary_release_date.lte' : 'first_air_date.lte']: new Date().toISOString().slice(0, 10),
        watch_region: services.length ? region : null,
        with_watch_providers: services.join('|') || null,
        with_watch_monetization_types: services.length ? 'flatrate' : null,
    })
    return getWrapper<MediaListProps>(`3/discover/${kind}?${params}`)
}
