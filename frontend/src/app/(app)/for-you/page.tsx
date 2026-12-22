'use client'

import Link from 'next/link'
import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import { getForYouData } from '@/utils/recommendations'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'
import MediaSection from '@/components/media/mediaSection'
import { Empty, PageHead } from '@/components/library/library'
import { buttonClasses } from '@/ui/button'
import { plural } from '@/utils/format'

async function renderForYouPage() {
    const ms = await loadMediaState()
    const watched = ms.watched
    const data = await getForYouData(watched, [...watched.map((w) => w.tmdb_id), ...ms.list.listedIds])
    const rated = watched.filter((w) => w.rating != null).length

    return (
        <MediaStateProvider state={ms}>
            <PageHead title='For you'>
                <Link href='/library/rate' className={buttonClasses('glass', 'sm')}>
                    Rate more to sharpen this
                </Link>
                <p className='w-full -mt-1 text-subtle-foreground'>
                    Built from {plural(rated, 'rating')} and {plural(watched.length, 'title')} you’ve watched.
                </p>
            </PageHead>

            {data.seedCount === 0 ? (
                <Empty cta={{ href: '/library/rate', label: 'Start rating' }}>Mark a few titles watched and rate the ones you loved. Rows built around them show up here.</Empty>
            ) : (
                <div className='flex flex-col gap-sec'>
                    <MediaSection title='Top picks for you' items={data.topPicks} filterable />
                    {data.seedRows.map(({ seed, items }) => (
                        <MediaSection
                            key={seed.id}
                            items={items}
                            title={
                                <>
                                    <span className='text-muted-foreground font-[550]'>Because you loved </span>
                                    <Link href={`/${seed.type}?id=${seed.id}`}>{seed.title}</Link>
                                </>
                            }
                        />
                    ))}
                    {data.hiddenGems.length >= 4 && <MediaSection title='Hidden gems' items={data.hiddenGems} filterable />}
                    {data.freshPicks.length >= 4 && <MediaSection title='Fresh releases' items={data.freshPicks} filterable />}
                    {data.genreRows.map((row) => (
                        <MediaSection key={row.genreId} title={row.title} items={row.items} filterable />
                    ))}
                    {data.seedRows.length === 0 && (
                        <Empty cta={{ href: '/library/rate', label: 'Start rating' }}>Rate something four or five stars and rows built around it show up here.</Empty>
                    )}
                </div>
            )}
        </MediaStateProvider>
    )
}

export default function ForYouPage() {
    return (
        <>
            <title>For you · Tendril</title>
            {useLoad('for-you', renderForYouPage) ?? <Loading />}
        </>
    )
}
