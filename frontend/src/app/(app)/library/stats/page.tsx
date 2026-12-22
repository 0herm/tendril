'use client'

import Link from 'next/link'
import { Star } from 'lucide-react'
import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import { watchedDetails, watchTotals } from '@/utils/stats'
import { plural } from '@/utils/format'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'
import MediaSection from '@/components/media/mediaSection'
import { Empty, PageHead } from '@/components/library/library'

const BAR_ROW = 'grid grid-cols-[120px_1fr] sm:grid-cols-[170px_1fr] items-center gap-3.5 h-[34px]'
const COL = 'flex-1 flex flex-col items-center justify-end h-full gap-1.5 text-[13px] tabular-nums'

function Block({ title, caption, children }: { title: string; caption: string; children: React.ReactNode }) {
    return (
        <div className='min-w-0'>
            <h3 className='display text-xl leading-[1.2] mb-1'>{title}</h3>
            <p className='mb-5 text-sm text-muted-foreground'>{caption}</p>
            {children}
        </div>
    )
}

async function renderPage() {
    const ms = await loadMediaState()
    const rows = await watchedDetails(ms.watched)
    const t = watchTotals(rows)
    const seen = rows.filter((r) => r.item.type === 'movie' || (r.item.watched_seasons ?? []).length > 0)

    if (!seen.length) {
        return (
            <>
                <PageHead title='Stats' />
                <Empty cta={{ href: '/discover', label: 'Browse Discover' }}>Mark something watched and your stats start here.</Empty>
            </>
        )
    }

    const genres = new Map<string, number>()
    const decades = new Map<number, number>()
    for (const { details: d } of seen) {
        for (const g of d.genres ?? []) genres.set(g.name, (genres.get(g.name) ?? 0) + 1)
        const y = Number(('release_date' in d ? d.release_date : d.first_air_date)?.slice(0, 4))
        if (y) decades.set(Math.floor(y / 10) * 10, (decades.get(Math.floor(y / 10) * 10) ?? 0) + 1)
    }
    const G = [...genres].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10)
    const gmax = G[0]?.[1] ?? 1
    const Y = [...decades].sort((a, b) => a[0] - b[0])
    const ymax = Math.max(...Y.map(([, n]) => n), 1)

    const rated = rows.filter((r) => r.item.rating)
    const dist = [5, 4, 3, 2, 1].map((n) => [n, rated.filter((r) => r.item.rating === n).length] as const)
    const dmax = Math.max(...dist.map(([, c]) => c), 1)
    const avg = rated.length ? rated.reduce((a, r) => a + r.item.rating!, 0) / rated.length : 0
    const favourites = rated
        .filter((r) => r.item.rating! >= 4)
        .sort((a, b) => b.item.rating! - a.item.rating!)
        .map((r) => r.details)
    const unit = 'text-[0.5em] text-subtle-foreground tracking-[-0.02em]'

    return (
        <MediaStateProvider state={ms} hideWatched>
            <PageHead title='Stats' />
            <div className='display text-[60px] sm:text-[96px] leading-[0.9] tracking-[-0.04em] tabular-nums'>
                {Math.floor(t.minutes / 60).toLocaleString('en-GB')}
                <small className={`${unit} ml-[0.05em] mr-[0.15em]`}>h</small>
                {t.minutes % 60}
                <small className={`${unit} ml-[0.05em]`}>m</small>
            </div>
            <p className='mt-2.5 max-w-[60ch] text-base sm:text-lg text-subtle-foreground [&_b]:font-semibold [&_b]:text-foreground'>
                watched across <b>{plural(t.movies, 'movie')}</b> and <b>{plural(t.shows, 'show')}</b>, {plural(t.episodes, 'episode')} in all.
                {t.top && (
                    <>
                        {' '}
                        Most of it was{' '}
                        <Link href={`/show?id=${t.top.id}`} className='font-semibold text-foreground hover:underline'>
                            {t.top.name}
                        </Link>
                        , {plural(t.top.episodes, 'episode')}.
                    </>
                )}
            </p>

            <div className='grid grid-cols-1 min-[1100px]:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-10 min-[1100px]:gap-14 pt-9 sm:pt-12'>
                <Block title='Genres you watch' caption='Titles per genre. A title can count in several.'>
                    {G.map(([name, n]) => (
                        <div key={name} className={`${BAR_ROW} ${n === gmax ? '' : 'text-subtle-foreground'}`}>
                            <span className='text-[15px] truncate' title={name}>
                                {name}
                            </span>
                            <div className={`flex items-center gap-2.5 text-sm tabular-nums ${n === gmax ? 'font-semibold' : 'text-muted-foreground'}`}>
                                <i className={`h-2.5 rounded-r-[5px] ${n === gmax ? 'bg-brand' : 'bg-surface-3'}`} style={{ width: `${(n / gmax) * 82}%` }} />
                                {n}
                            </div>
                        </div>
                    ))}
                </Block>
                <Block title='When they came out' caption='Titles by decade of release.'>
                    <div className='flex items-end gap-2 h-[220px] px-1 border-b border-border'>
                        {Y.map(([dec, n]) => (
                            <div key={dec} className={`${COL} ${n === ymax ? 'font-semibold text-foreground' : 'text-subtle-foreground'}`}>
                                {n}
                                <i className={`w-full max-w-10 rounded-t-[5px] ${n === ymax ? 'bg-brand' : 'bg-surface-3'}`} style={{ height: `${(n / ymax) * 80}%` }} />
                            </div>
                        ))}
                    </div>
                    <div className='flex gap-2 px-1 pt-2'>
                        {Y.map(([dec, n]) => (
                            <span key={dec} className={`flex-1 text-center text-xs ${n === ymax ? 'text-foreground' : 'text-muted-foreground'}`}>
                                {dec}s
                            </span>
                        ))}
                    </div>
                </Block>
            </div>

            {rated.length > 0 && (
                <div className='flex flex-col gap-sec pt-9 sm:pt-12'>
                    <Block title='Your ratings' caption={`${plural(rated.length, 'rating')}, ${avg.toFixed(1)} stars on average.`}>
                        <div className='grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 max-w-[420px]'>
                            {dist.map(([n, c]) => (
                                <div key={n} className='contents'>
                                    <span aria-label={plural(n, 'star')} className='flex gap-0.5'>
                                        {Array.from({ length: n }, (_, i) => (
                                            <Star key={i} className='size-3 fill-star stroke-none' />
                                        ))}
                                    </span>
                                    <i className='h-2.5 rounded-r-[5px] bg-star opacity-85' style={{ width: `${(c / dmax) * 100}%` }} />
                                    <em className='not-italic text-sm text-muted-foreground tabular-nums'>{c}</em>
                                </div>
                            ))}
                        </div>
                    </Block>
                    {favourites.length > 0 && <MediaSection title='Your favourites' items={favourites} />}
                </div>
            )}
        </MediaStateProvider>
    )
}

export default function Page() {
    return useLoad('stats', renderPage) ?? <Loading />
}
