'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { discover, getPopularMovies, getPopularShows, getTopRatedMovies, getTopRatedShows } from '@/utils/tmdbApi'
import { ArrowRight } from 'lucide-react'

import { Segmented } from '@/ui/segmented'
import SurpriseMe, { discoverPool } from '@/components/discover/surpriseMe'

type Art = Record<number, string>
const artCache = new Map<string, Art>()

async function loadArt(kind: 'movie' | 'tv', genres: Genre[], onFirst: (art: Art) => void) {
    const art: Art = {}
    const used = new Set<string>()
    const take = (genre: Genre, items: MediaItemProps[], filter: boolean) => {
        const hit = items.find((i) => i.backdrop_path && !used.has(i.backdrop_path) && (!filter || ('genre_ids' in i && i.genre_ids.includes(genre.id))))
        if (hit?.backdrop_path) {
            used.add(hit.backdrop_path)
            art[genre.id] = hit.backdrop_path
        }
    }
    const lists = await Promise.all(kind === 'movie' ? [getPopularMovies(), getTopRatedMovies()] : [getPopularShows(), getTopRatedShows()])
    const pool = lists.flatMap((l) => l.data?.results ?? [])
    genres.forEach((g) => take(g, pool, true))
    onFirst({ ...art })
    const missing = genres.filter((g) => !art[g.id])
    const extra = await Promise.all(missing.map((g) => discover(kind, g.id)))
    missing.forEach((g, i) => take(g, extra[i].data?.results ?? [], false))
    return art
}

export default function DiscoverBrowser({ movieGenres, tvGenres }: { movieGenres: Genre[]; tvGenres: Genre[] }) {
    const [tab, setTab] = useState<'movies' | 'shows'>('movies')
    const genres = tab === 'movies' ? movieGenres : tvGenres
    const genreKey = genres.map((g) => g.id).join()
    const [art, setArt] = useState<Record<string, Art>>({})
    useEffect(() => {
        const cached = artCache.get(tab)
        if (cached) {
            setArt((a) => ({ ...a, [tab]: cached }))
            return
        }
        let live = true
        const show = (next: Art) => { if (live) setArt((a) => ({ ...a, [tab]: next })) }
        loadArt(tab === 'movies' ? 'movie' : 'tv', genres, show).then((full) => {
            artCache.set(tab, full)
            show(full)
        })
        return () => { live = false }
    }, [tab, genreKey])
    const backdrops = art[tab] ?? {}

    return (
        <div className='flex flex-col gap-6 w-full'>
            <div className='flex flex-wrap items-center gap-x-4 gap-y-3'>
                <h1 className='page-title mr-auto'>Discover</h1>
                <Segmented
                    value={tab}
                    onChange={setTab}
                    options={[
                        { value: 'movies', label: 'Movies' },
                        { value: 'shows', label: 'Shows' },
                    ]}
                />
                <SurpriseMe key={tab} load={() => discoverPool(tab)} />
            </div>

            <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5'>
                {genres.map((genre, i) => {
                    const backdrop = backdrops[genre.id]
                    return (
                        <Link
                            key={`${tab}-${genre.id}`}
                            href={`/discover/${tab}?genre=${genre.id}&name=${encodeURIComponent(genre.name)}`}
                            className={
                                'genre-card-animate pressable group relative flex flex-col justify-end p-4 h-28 sm:h-32 overflow-hidden ' +
                                'rounded-2xl bg-surface-1 border border-border/50 ' +
                                'hover:border-border-strong hover:bg-surface-2 hover:-translate-y-0.5'
                            }
                            style={{ animationDelay: `${i * 25}ms` }}
                        >
                            {backdrop && (
                                <>
                                    <Image
                                        src={`https://image.tmdb.org/t/p/w780${backdrop}`}
                                        alt=''
                                        fill
                                        className={
                                            'object-cover opacity-55 transition-[scale,opacity] duration-300 ' +
                                            'group-hover:scale-[1.03] group-hover:opacity-70 animate-[fade-in_400ms_ease-out]'
                                        }
                                    />
                                    <div className='absolute inset-0 bg-linear-to-t from-black/85 via-black/30 to-black/10' />
                                </>
                            )}
                            <div className='relative flex items-end justify-between gap-2'>
                                <span className='text-[15px] font-semibold leading-tight tracking-tight text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.6)]'>
                                    {genre.name}
                                </span>
                                <ArrowRight
                                    className={
                                        'relative h-3.5 w-3.5 text-white/80 shrink-0 opacity-0 -translate-x-1 ' +
                                        'group-hover:opacity-100 group-hover:translate-x-0 transition-[opacity,translate] duration-200'
                                    }
                                />
                            </div>
                        </Link>
                    )
                })}
            </div>
        </div>
    )
}
