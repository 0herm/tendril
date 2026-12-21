'use client'

import { useLoad } from '@/utils/useLoad'
import { getLists } from '@/utils/queries'
import { listPreviews } from '@/utils/library'
import { GridSkeleton, ListsGrid, PageHead } from '@/components/library/library'

async function renderPage() {
    const lists = await listPreviews((await getLists()).data ?? [])
    return (
        <>
            <PageHead title='Lists' />
            <ListsGrid initial={lists} />
        </>
    )
}

export default function Page() {
    return useLoad('library-lists', renderPage) ?? <GridSkeleton title='Lists' />
}
