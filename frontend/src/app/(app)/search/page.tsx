'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Loader2, Search, Star, X } from 'lucide-react'
import { useLoad } from '@/utils/useLoad'
import { getSearch, getTrending } from '@/utils/tmdbApi'
import { fmtDate, releaseDate, tmdbImg, plural } from '@/utils/format'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'
import SectionHeading from '@/components/media/sectionHeading'
import { Empty, PageHead, PosterGrid } from '@/components/library/library'
import { Segmented } from '@/ui/segmented'
import { buttonClasses } from '@/ui/button'

type Kind = 'all' | 'movie' | 'tv'
type Item = TrendingItemProps & { first_air_date?: string }

const RECENT = 'tendril-recent-searches'
const readRecent = (): string[] => {
    try {
        return JSON.parse(localStorage.getItem(RECENT) ?? '[]')
    } catch {
        return []
    }
}
const writeRecent = (xs: string[]) => {
    try {
        localStorage.setItem(RECENT, JSON.stringify(xs))
    } catch {
        /* private mode */
    }
}

const year = (i: Item) => releaseDate(i).slice(0, 4)

function TopResult({ item, onOpen }: { item: Item; onOpen: () => void }) {
    const type = item.media_type === 'tv' ? 'show' : 'movie'
    const date = item.release_date ?? item.first_air_date
    return (
        <Link
            href={`/${type}?id=${item.id}`}
            onClick={onOpen}
            className='group relative flex items-end min-h-[200px] sm:min-h-[260px] p-5 sm:p-8 rounded-2xl overflow-hidden bg-surface-1 max-w-[1000px]'
        >
            <img
                src={tmdbImg(item.backdrop_path, 'w1280')}
                alt=''
                className='absolute inset-0 size-full object-cover object-[center_25%] transition-transform duration-700 ease-out group-hover:scale-103'
            />
            <div
                className={
                    'absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-border ' + 'bg-linear-to-r from-[oklch(0.09_0_0/0.92)] via-[oklch(0.09_0_0/0.55)] to-transparent'
                }
            />
            <div className='relative max-w-[520px]'>
                <p className='label text-subtle-foreground'>Top result</p>
                <h2 className='mt-1.5 display text-[28px] sm:text-[40px] leading-none tracking-[-0.03em]'>{item.title ?? item.name}</h2>
                <p className='mt-2.5 flex flex-wrap items-center gap-x-2.5 text-sm text-subtle-foreground'>
                    <span>{type === 'show' ? 'TV series' : 'Movie'}</span>
                    {date && (
                        <>
                            <span className='text-white/30'>·</span>
                            <span>{fmtDate(date, { year: 'numeric' })}</span>
                        </>
                    )}
                    {item.vote_average > 0 && (
                        <>
                            <span className='text-white/30'>·</span>
                            <span className='inline-flex items-center gap-1 font-semibold text-foreground'>
                                <Star className='size-[13px] fill-star stroke-none' />
                                {item.vote_average.toFixed(1)}
                            </span>
                        </>
                    )}
                </p>
                {item.overview && <p className='max-sm:hidden mt-3 text-[15px] leading-relaxed text-subtle-foreground line-clamp-2'>{item.overview}</p>}
            </div>
        </Link>
    )
}

async function loadState() {
    const [ms, trending] = await Promise.all([loadMediaState(), getTrending()])
    return { ms, trending: (trending.data?.results ?? []).slice(0, 12) }
}

function SearchView() {
    const params = useSearchParams()
    const state = useLoad('search-state', loadState)
    const [q, setQ] = useState(params.get('q') ?? '')
    const [kind, setKind] = useState<Kind>('all')
    const [results, setResults] = useState<Item[] | null>(null)
    const [pages, setPages] = useState({ page: 1, total: 1 })
    const [busy, setBusy] = useState(false)
    const [recent, setRecent] = useState<string[]>([])
    const input = useRef<HTMLInputElement>(null)
    const term = q.trim()

    useEffect(() => setRecent(readRecent()), [])

    useEffect(() => {
        window.history.replaceState(null, '', term ? `/search?q=${encodeURIComponent(term)}` : '/search')
        if (term.length < 2) {
            setResults(null)
            return
        }
        let live = true
        const t = setTimeout(async () => {
            setBusy(true)
            const { data } = await getSearch(term)
            if (!live) return
            setResults(data?.results ?? [])
            setPages({ page: 1, total: data?.total_pages ?? 1 })
            setKind('all')
            setBusy(false)
        }, 250)
        return () => {
            live = false
            clearTimeout(t)
        }
    }, [term])

    async function more() {
        setBusy(true)
        const next = pages.page + 1
        const { data } = await getSearch(term, next)
        setResults((r) => [...(r ?? []), ...(data?.results ?? [])])
        setPages({ page: next, total: data?.total_pages ?? next })
        setBusy(false)
    }

    function remember() {
        if (!term) return
        const next = [term, ...recent.filter((r) => r.toLowerCase() !== term.toLowerCase())].slice(0, 8)
        setRecent(next)
        writeRecent(next)
    }

    const shown = (results ?? []).filter((r) => kind === 'all' || r.media_type === kind)
    const top = kind === 'all' && shown[0]?.backdrop_path ? shown[0] : null
    const grid = top ? shown.slice(1) : shown
    const count = (k: Kind) => (results ?? []).filter((r) => k === 'all' || r.media_type === k).length

    const body = (
        <>
            <div className='relative max-w-[720px]'>
                <Search className='absolute left-4.5 top-1/2 -translate-y-1/2 size-5 text-muted-foreground pointer-events-none' />
                <input
                    ref={input}
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            remember()
                            input.current?.blur()
                        }
                    }}
                    autoFocus
                    type='search'
                    enterKeyHint='search'
                    placeholder='Search titles'
                    aria-label='Search titles'
                    className={
                        'w-full h-13 pl-12 pr-12 rounded-full bg-surface-1 text-[17px] outline-none ring-1 ring-inset ring-border ' +
                        'placeholder:text-muted-foreground focus:ring-2 focus:ring-brand [&::-webkit-search-cancel-button]:hidden'
                    }
                />
                {busy ? (
                    <Loader2 className='absolute right-4.5 top-1/2 -translate-y-1/2 size-5 text-muted-foreground animate-spin' />
                ) : (
                    q && (
                        <button
                            type='button'
                            aria-label='Clear search'
                            onClick={() => {
                                setQ('')
                                input.current?.focus()
                            }}
                            className='absolute right-2.5 top-1/2 -translate-y-1/2 grid place-items-center size-9 rounded-full hover:bg-white/8 cursor-pointer'
                        >
                            <X className='size-[18px]' />
                        </button>
                    )
                )}
            </div>

            {results === null ? (
                <div className='flex flex-col gap-sec mt-8 sm:mt-10'>
                    {recent.length > 0 && (
                        <section className='flex flex-col gap-3.5'>
                            <SectionHeading
                                action={
                                    <button
                                        type='button'
                                        onClick={() => {
                                            setRecent([])
                                            writeRecent([])
                                        }}
                                        className='text-sm text-subtle-foreground hover:text-foreground cursor-pointer'
                                    >
                                        Clear
                                    </button>
                                }
                            >
                                Recent searches
                            </SectionHeading>
                            <div className='flex flex-wrap gap-2'>
                                {recent.map((r) => (
                                    <button key={r} type='button' onClick={() => setQ(r)} className={buttonClasses('glass', 'sm')}>
                                        {r}
                                    </button>
                                ))}
                            </div>
                        </section>
                    )}
                    {state && state.trending.length > 0 && (
                        <section className='flex flex-col gap-3.5 sm:gap-4.5'>
                            <SectionHeading>Trending now</SectionHeading>
                            <PosterGrid items={state.trending} />
                        </section>
                    )}
                </div>
            ) : results.length === 0 ? (
                <div className='mt-8'>
                    <Empty>No matches for “{term}”. Check the spelling, or try the original title.</Empty>
                </div>
            ) : (
                <div
                    className='flex flex-col gap-6 sm:gap-8 mt-6'
                    onClickCapture={(e) => {
                        if ((e.target as HTMLElement).closest('a')) remember()
                    }}
                >
                    <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
                        <Segmented
                            value={kind}
                            onChange={setKind}
                            options={[
                                { value: 'all', label: `All ${count('all')}` },
                                { value: 'movie', label: `Movies ${count('movie')}` },
                                { value: 'tv', label: `Shows ${count('tv')}` },
                            ]}
                        />
                        <span className='text-sm text-muted-foreground'>
                            {plural(shown.length, 'result')}
                            {pages.page < pages.total ? ' so far' : ''}
                        </span>
                    </div>
                    {top && <TopResult item={top} onOpen={remember} />}
                    {grid.length > 0 && <PosterGrid items={grid} sub={(i) => year(i as Item)} />}
                    {pages.page < pages.total && (
                        <button type='button' onClick={more} disabled={busy} className={buttonClasses('glass', 'default', 'self-center')}>
                            {busy ? 'Loading…' : 'Show more'}
                        </button>
                    )}
                </div>
            )}
        </>
    )

    return (
        <>
            <PageHead title='Search' />
            {state ? <MediaStateProvider state={state.ms}>{body}</MediaStateProvider> : body}
        </>
    )
}

export default function SearchPage() {
    return (
        <div className='w-full px-gx pt-[calc(var(--spacing-hh)+1.25rem)] pb-8'>
            <SearchView />
        </div>
    )
}
