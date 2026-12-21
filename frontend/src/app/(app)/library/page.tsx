'use client'

import Link from 'next/link'
import { ChevronRight, Settings, Star } from 'lucide-react'
import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import { getLists } from '@/utils/queries'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'
import { getTrackedShows, getUpNext } from '@/utils/continueWatching'
import { watchedDetails, watchTotals } from '@/utils/stats'
import { detailsAll, listPreviews } from '@/utils/library'
import { daysUntil, releaseDate, serviceSub } from '@/utils/format'
import MediaSection from '@/components/media/mediaSection'
import SectionHeading from '@/components/media/sectionHeading'
import { ContinueRail } from '@/components/media/continueCard'
import { ListsGrid, PageHead } from '@/components/library/library'
import SurpriseMe from '@/components/discover/surpriseMe'

const PILL = 'inline-flex items-center gap-1.5 self-center h-[30px] px-3 rounded-full bg-surface-2 hover:bg-surface-3 ' +
    'ring-1 ring-inset ring-border text-[13px] font-semibold cursor-pointer'

async function renderPage() {
    const msP = loadMediaState()
    const [ms, details, watched, upNext, lists] = await Promise.all([
        msP,
        msP.then((m) => detailsAll(m.list.items)),
        msP.then((m) => watchedDetails(m.watched)),
        getTrackedShows().then(getUpNext),
        getLists().then(({ data }) => listPreviews(data ?? [])),
    ])

    const list = { ...ms.list, details }
    const services = ms.settings.streaming_providers ?? []
    const region = ms.settings.region
    const totals = watchTotals(watched)
    const unrated = watched.filter((w) => w.item.rating == null).length
    const candidates = list.details
        .filter((d) => !!releaseDate(d) && daysUntil(releaseDate(d)) <= 0)
        .map((d) => ({ href: `/${'first_air_date' in d ? 'show' : 'movie'}?id=${d.id}`, poster: d.poster_path }))

    const kpi = (n: number, label: string, unit = '') => (
        <div className='min-w-0 py-0.5 pr-2 pl-3 sm:pr-4 sm:pl-5 border-l border-border first:border-l-0 first:pl-0'>
            <b className='block display text-2xl sm:text-[34px] leading-none tracking-[-0.03em] tabular-nums'>
                {n.toLocaleString('en-GB')}
                {unit && <small className='ml-0.5 text-[0.55em] text-subtle-foreground tracking-normal'>{unit}</small>}
            </b>
            <span className='block mt-1.5 sm:mt-2 text-xs sm:text-[13px] text-muted-foreground'>{label}</span>
        </div>
    )

    return (
        <MediaStateProvider state={ms} hideWatched>
            <PageHead title='Library'>
                <Link
                    href='/library/settings'
                    aria-label='Settings'
                    data-tip='Settings'
                    className='relative grid place-items-center size-9 sm:size-[38px] rounded-full bg-white/8 hover:bg-white/15'
                >
                    <Settings className='size-[18px]' />
                </Link>
            </PageHead>

            <Link
                href='/library/stats'
                aria-label='Your stats'
                className='grid grid-cols-[repeat(3,minmax(0,1fr))_auto] items-center max-w-[720px] py-4.5 border-y border-border hover:opacity-80 transition-opacity'
            >
                {kpi(Math.floor(totals.minutes / 60), 'watched', 'h')}
                {kpi(totals.episodes, totals.episodes === 1 ? 'episode' : 'episodes')}
                {kpi(totals.movies, totals.movies === 1 ? 'movie' : 'movies')}
                <span className='inline-flex items-center gap-0.5 text-sm font-semibold text-subtle-foreground'>
                    Stats<ChevronRight className='size-[18px]' />
                </span>
            </Link>

            <div className='flex flex-col gap-sec mt-sec'>
                <ContinueRail items={upNext} />
                <MediaSection
                    title='Watchlist'
                    items={list.details}
                    href='/library/watchlist'
                    sub={(item) => serviceSub(item, services, region)}
                    action={candidates.length > 1 && <SurpriseMe load={() => candidates} className={PILL} />}
                />
                <MediaSection
                    title='Recently watched'
                    items={watched.slice(0, 20).map((w) => w.details)}
                    href='/library/watched'
                    action={
                        <Link
                            href='/library/rate'
                            className={PILL}
                        >
                            <Star className='size-[13px] fill-star stroke-none' />
                            {unrated ? `Rate ${unrated}` : 'Rate more'}
                        </Link>
                    }
                />
                <section className='flex flex-col gap-3.5 sm:gap-4.5'>
                    <SectionHeading href={lists.length ? '/library/lists' : undefined}>Lists</SectionHeading>
                    <ListsGrid initial={lists} />
                </section>
            </div>
        </MediaStateProvider>
    )
}

export default function Page() {
    return useLoad('library', renderPage) ?? <Loading />
}
