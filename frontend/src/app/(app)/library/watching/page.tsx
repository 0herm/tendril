'use client'

import { useLoad } from '@/utils/useLoad'
import { getTrackedShows, getUpNext } from '@/utils/continueWatching'
import ContinueCard from '@/components/media/continueCard'
import { Empty, GridSkeleton, PageHead, Toolbar } from '@/components/library/library'
import { plural } from '@/utils/format'

async function renderPage() {
    const upNext = await getUpNext(await getTrackedShows())
    return (
        <>
            <PageHead title='Watching' />
            {upNext.length ? (
                <>
                    <Toolbar>{plural(upNext.length, 'show')} in progress</Toolbar>
                    <div className='grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-x-4.5 gap-y-8'>
                        {upNext.map((u) => (
                            <ContinueCard key={u.show.id} initial={u} />
                        ))}
                    </div>
                </>
            ) : (
                <Empty>Nothing in progress. Mark an episode of any show watched to start tracking it.</Empty>
            )}
        </>
    )
}

export default function Page() {
    return useLoad('library-watching', renderPage) ?? <GridSkeleton title='Watching' />
}
