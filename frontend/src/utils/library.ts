import { getDetailsMovie, getDetailsShow } from '@/utils/tmdbApi'
import { tmdbImg } from '@/utils/format'

export type ListPreview = { id: number; name: string; count: number; images: string[] }

export const getDetails = (type: MediaType, id: number, full = false) => (type === 'show' ? getDetailsShow(id, full) : getDetailsMovie(id, full))

export async function detailsOf(m: { tmdb_id: number; type: MediaType }): Promise<MovieDetailsProps | ShowDetailsProps | null> {
    return (await getDetails(m.type, m.tmdb_id)).data
}

export async function detailsAll(items: { tmdb_id: number; type: MediaType }[]) {
    return (await Promise.all(items.map(detailsOf))).filter((d) => d !== null)
}

export async function listPreviews(lists: UserList[]): Promise<ListPreview[]> {
    return Promise.all(
        lists.map(async (l) => ({
            id: l.id,
            name: l.name,
            count: l.items.length,
            images: (await detailsAll(l.items.slice(0, 4))).map((d) => (d.backdrop_path ? tmdbImg(d.backdrop_path, 'w300') : tmdbImg(d.poster_path, 'w185'))).filter(Boolean),
        })),
    )
}
