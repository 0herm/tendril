'use client'

import Link from 'next/link'
import { useLoad } from '@/utils/useLoad'
import { getLists } from '@/utils/queries'
import { getDetailsShow, getUpcomingMovies, getUpcomingShows } from '@/utils/tmdbApi'
import { getTrackedShows } from '@/utils/continueWatching'
import { detailsAll } from '@/utils/library'
import { daysUntil, fmtDate, tmdbImg, when } from '@/utils/format'
import { comingUp, followedSoon, type Soon } from '@/components/media/comingUp'
import MediaSection from '@/components/media/mediaSection'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'
import { Empty, GridSkeleton, PageHead } from '@/components/library/library'

const ROW = 'group grid grid-cols-[128px_minmax(0,1fr)_auto] sm:grid-cols-[144px_minmax(0,1fr)_auto] gap-3.5 sm:gap-4.5 items-center'
const THUMB = 'relative aspect-video rounded-lg overflow-hidden bg-surface-2 ring-1 ring-border transition-transform duration-350 ease-out group-hover:-translate-y-0.5'

function Day({ date, items, services, region }: { date: string; items: Soon[]; services: number[]; region: string }) {
    const days = daysUntil(date)
    return (
        <div className='grid sm:grid-cols-[150px_minmax(0,1fr)] gap-3.5 sm:gap-7 py-4.5 sm:py-6 border-t border-border'>
            <div className='max-sm:flex max-sm:items-baseline max-sm:gap-2.5'>
                <b className='block display text-[28px] sm:text-[40px] leading-none tracking-[-0.03em] tabular-nums'>{fmtDate(date, { day: 'numeric' })}</b>
                <span className='block sm:mt-2 text-xs font-semibold tracking-[0.06em] uppercase text-muted-foreground'>
                    {fmtDate(date, { weekday: 'short' })} · {fmtDate(date, { month: 'short' })}
                </span>
                {days < 7 && <em className='block max-sm:ml-auto sm:mt-1.5 not-italic whitespace-nowrap text-xs sm:text-[13px] font-semibold text-brand'>{when(date)}</em>}
            </div>
            <div className='flex flex-col gap-3.5'>
                {items.map((s) => {
                    const flat = s.providers?.results?.[region]?.flatrate ?? []
                    const pv = flat.find((p) => services.includes(p.provider_id)) ?? flat[0]
                    const img = s.backdrop ?? s.poster
                    return (
                        <Link key={s.id} href={`/${s.type}?id=${s.id}`} className={ROW}>
                            <span className={THUMB}>
                                {img && (
                                    <img
                                        src={tmdbImg(img, s.backdrop ? 'w300' : 'w185')}
                                        srcSet={s.backdrop ? `${tmdbImg(img, 'w300')} 1x, ${tmdbImg(img, 'w780')} 2x` : undefined}
                                        alt=''
                                        loading='lazy'
                                        className='size-full object-cover'
                                    />
                                )}
                            </span>
                            <span className='min-w-0'>
                                <b className='block text-[15px] font-semibold truncate'>{s.title}</b>
                                <small className='block mt-0.5 text-sm text-muted-foreground truncate'>{s.what}</small>
                            </span>
                            {pv ? (
                                <img
                                    src={tmdbImg(pv.logo_path, 'w92')}
                                    alt={pv.provider_name}
                                    title={pv.provider_name}
                                    className='size-7 sm:size-[30px] rounded-lg ring-1 ring-border'
                                />
                            ) : (
                                <span />
                            )}
                        </Link>
                    )
                })}
            </div>
        </div>
    )
}

async function renderPage() {
    const airingP = getUpcomingShows().then((r) =>
        Promise.all((r.data?.results ?? []).slice(0, 12).map(async (s) => ({ ...s, next: (await getDetailsShow(s.id, false)).data?.next_episode_to_air }))),
    )
    const [ms, lists, tracked, cinema, followed] = await Promise.all([loadMediaState(), getLists(), getTrackedShows(), getUpcomingMovies(), followedSoon()])
    const services = ms.settings.streaming_providers ?? []
    const region = ms.settings.region

    const listed = [...ms.list.items, ...(lists.data ?? []).flatMap((l) => l.items)]
    const seen = new Set(tracked.map((t) => t.show.id))
    const listDetails = await detailsAll(listed.filter((m) => !seen.has(m.tmdb_id) && !!seen.add(m.tmdb_id)))
    const agenda = comingUp([...tracked.map((t) => t.show), ...listDetails], Infinity, Infinity, followed)
    const byDay = new Map<string, Soon[]>()
    for (const s of agenda) byDay.set(s.date, [...(byDay.get(s.date) ?? []), s])

    const soonInCinemas = (cinema.data?.results ?? []).filter((m) => m.release_date && daysUntil(m.release_date) >= 0).sort((a, b) => a.release_date.localeCompare(b.release_date))
    const airing = await airingP

    return (
        <MediaStateProvider state={ms}>
            <PageHead title='Upcoming'>
                <p className='w-full -mt-1 text-subtle-foreground'>New episodes and releases from everything you track.</p>
            </PageHead>
            {byDay.size ? (
                <div className='max-w-[1000px]'>
                    {[...byDay].map(([date, items]) => (
                        <Day key={date} date={date} items={items} services={services} region={region} />
                    ))}
                </div>
            ) : (
                <Empty cta={{ href: '/discover', label: 'Browse Discover' }}>
                    Nothing scheduled for what you track. Add shows that are still airing, or films that aren’t out yet, and their dates land here.
                </Empty>
            )}
            <div className='flex flex-col gap-sec mt-sec'>
                <MediaSection
                    title='In cinemas soon'
                    items={soonInCinemas}
                    type='movie'
                    href='/browse?list=movie_upcoming'
                    sub={(m) => when((m as TrendingItemProps).release_date)}
                />
                <MediaSection
                    title='On the air this week'
                    items={airing}
                    type='show'
                    href='/browse?list=tv_on_air'
                    filterable
                    sub={(s) => {
                        const n = (s as (typeof airing)[number]).next
                        return n?.air_date && daysUntil(n.air_date) >= 0 ? `E${n.episode_number} · ${when(n.air_date)}` : ''
                    }}
                />
            </div>
        </MediaStateProvider>
    )
}

export default function Page() {
    return useLoad('upcoming', renderPage) ?? <GridSkeleton title='Upcoming' />
}
