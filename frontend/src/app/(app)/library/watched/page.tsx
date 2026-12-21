'use client'

import Link from 'next/link'
import { useLoad } from '@/utils/useLoad'
import { watchedDetails } from '@/utils/stats'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'
import SectionHeading from '@/components/media/sectionHeading'
import { Empty, GridSkeleton, PageHead, PosterGrid, Toolbar } from '@/components/library/library'
import { plural } from '@/utils/format'

const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', o).format(new Date(iso))

async function renderPage() {
    const ms = await loadMediaState()
    const rows = await watchedDetails(ms.watched)

    const months = new Map<string, typeof rows>()
    for (const r of rows) {
        const m = r.item.added_at ? fmt(r.item.added_at, { month: 'long', year: 'numeric' }) : 'Earlier'
        months.set(m, [...(months.get(m) ?? []), r])
    }
    const byId = new Map(rows.map((r) => [r.details.id, r.item]))
    const sub = (item: MediaItemProps) => {
        const w = byId.get(item.id)
        if (!w) return ''
        const day = w.added_at ? fmt(w.added_at, { day: 'numeric', month: 'short' }) : ''
        return [day, w.rating ? '★'.repeat(w.rating) : ''].filter(Boolean).join(' · ')
    }
    const unrated = rows.filter((r) => r.item.rating == null).length

    return (
        <MediaStateProvider state={ms} hideWatched>
            <PageHead title='Watched' />
            {rows.length ? (
                <>
                    <Toolbar actions={unrated ? <Link href='/library/rate'>Rate {unrated} unrated ›</Link> : undefined}>
                        {plural(rows.length, 'title')}
                    </Toolbar>
                    <div className='flex flex-col gap-sec'>
                        {[...months].map(([month, items]) => (
                            <section key={month} className='flex flex-col gap-3.5 sm:gap-4.5'>
                                <SectionHeading>{month}</SectionHeading>
                                <PosterGrid items={items.map((r) => r.details)} sub={sub} />
                            </section>
                        ))}
                    </div>
                </>
            ) : (
                <Empty>Nothing watched yet. Mark a movie or an episode watched and it lands here, month by month.</Empty>
            )}
        </MediaStateProvider>
    )
}

export default function Page() {
    return useLoad('library-watched', renderPage) ?? <GridSkeleton title='Watched' />
}
