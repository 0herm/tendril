'use client'

import Link from 'next/link'
import { useLoad } from '@/utils/useLoad'
import { getMovieCollection, getSimilarMovies, getSimilarShows } from '@/utils/tmdbApi'
import MediaSection from '@/components/media/mediaSection'
import SectionHeading from '@/components/media/sectionHeading'
import { useMediaState } from '@/components/watched/mediaStateContext'
import { Rail } from '@/ui/rail'
import { plural, tmdbImg } from '@/utils/format'

export function Cast({ cast }: { cast: CastMember[] }) {
    if (!cast.length) return null
    return (
        <section className='flex flex-col gap-3.5 sm:gap-4.5'>
            <SectionHeading>Cast</SectionHeading>
            <Rail>
                {cast.slice(0, 20).map((c) => (
                    <div key={c.id} className='w-[108px] sm:w-[120px] text-center'>
                        <div className='relative aspect-square rounded-full overflow-hidden bg-surface-2 ring-1 ring-border'>
                            {c.profile_path ? (
                                <img src={tmdbImg(c.profile_path, 'w185')} alt='' loading='lazy' className='size-full object-cover' />
                            ) : (
                                <span className='absolute inset-0 grid place-items-center display text-[22px] text-muted-foreground'>{c.name[0]}</span>
                            )}
                        </div>
                        <b className='block mt-3 text-sm font-medium leading-[1.3]'>{c.name}</b>
                        {c.character && <small className='block text-[13px] leading-[1.3] text-muted-foreground'>{c.character}</small>}
                    </div>
                ))}
            </Rail>
        </section>
    )
}

function Collection({ collection }: { collection: CollectionProps }) {
    const ms = useMediaState()
    const seen = collection.parts.filter((p) => ms?.isWatched(p.id)).length
    return (
        <Link href={`/collection?id=${collection.id}`} className='group relative flex items-end min-h-[180px] sm:min-h-[240px] p-5 sm:p-8 rounded-2xl overflow-hidden bg-surface-1'>
            {collection.backdrop_path && (
                <img
                    src={tmdbImg(collection.backdrop_path, 'w1280')}
                    alt=''
                    loading='lazy'
                    className='absolute inset-0 size-full object-cover transition-transform duration-800 ease-out group-hover:scale-103'
                />
            )}
            <div className='absolute inset-0 bg-linear-to-r from-[oklch(0.09_0_0/0.9)] to-[oklch(0.09_0_0/0.15)] to-70% ring-1 ring-inset ring-border rounded-[inherit]' />
            <div className='relative'>
                <small className='label text-subtle-foreground'>Part of</small>
                <b className='block display text-2xl sm:text-[30px] leading-[1.1] mt-1.5 mb-2'>{collection.name}</b>
                <span className='text-sm text-subtle-foreground'>
                    {plural(collection.parts.length, 'movie')} · {seen} watched
                </span>
            </div>
        </Link>
    )
}

async function renderExtras(id: number, media: MediaType, collectionId?: number) {
    const [similar, collection] = await Promise.all([media === 'movie' ? getSimilarMovies(id) : getSimilarShows(id), collectionId ? getMovieCollection(collectionId) : null])
    return (
        <>
            {collection?.data?.parts.length ? <Collection collection={collection.data} /> : null}
            <MediaSection title='More like this' items={similar.data} type={media} />
        </>
    )
}

export default function TitleExtras({ id, media, collectionId }: { id: number; media: MediaType; collectionId?: number }) {
    return useLoad(`title-extras:${media}:${id}`, () => renderExtras(id, media, collectionId)) ?? null
}
