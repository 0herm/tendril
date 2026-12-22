'use client'

import { useState } from 'react'
import { useLoad } from '@/utils/useLoad'
import { removeMedia } from '@/utils/queries'
import { detailsAll } from '@/utils/library'
import { serviceSub, plural } from '@/utils/format'
import { MediaStateProvider, loadMediaState, useMediaState } from '@/components/watched/mediaStateContext'
import { Empty, GridSkeleton, PageHead, PosterGrid, Toolbar } from '@/components/library/library'

function Watchlist({ initial }: { initial: (MovieDetailsProps | ShowDetailsProps)[] }) {
    const ms = useMediaState()
    const listId = ms?.listId
    const [items, setItems] = useState(initial)
    const [editing, setEditing] = useState(false)

    async function remove(item: MediaItemProps) {
        if (!listId) return
        const { error } = await removeMedia(item.id, listId)
        if (error) {
            console.error(error)
            return
        }
        setItems((xs) => xs.filter((x) => x.id !== item.id))
    }

    if (!items.length) return <Empty cta={{ href: '/discover', label: 'Browse Discover' }}>Your watchlist is empty. Add titles from any title page.</Empty>
    return (
        <>
            <Toolbar
                actions={
                    <button type='button' className='cursor-pointer' onClick={() => setEditing((e) => !e)}>
                        {editing ? 'Done' : 'Edit'}
                    </button>
                }
            >
                {plural(items.length, 'title')}
            </Toolbar>
            <PosterGrid items={items} sub={(item) => serviceSub(item, ms?.streamingProviders ?? [], ms?.region ?? 'GB')} onRemove={editing ? remove : undefined} />
        </>
    )
}

async function renderPage() {
    const ms = await loadMediaState()
    const details = await detailsAll(ms.list.items)
    return (
        <MediaStateProvider state={ms}>
            <PageHead title='Watchlist' />
            <Watchlist initial={details} />
        </MediaStateProvider>
    )
}

export default function Page() {
    return useLoad('library-watchlist', renderPage) ?? <GridSkeleton title='Watchlist' />
}
