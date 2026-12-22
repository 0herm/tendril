'use client'

import { useEffect, useRef, useState } from 'react'
import { Empty, PosterGrid, SkeletonTiles, Toolbar } from '@/components/library/library'
import { plural } from '@/utils/format'

export default function LoadMore({
    fetchPage,
    noun,
    sub,
    empty,
}: {
    fetchPage: (page: number) => Promise<MediaListProps | null>
    noun: string
    sub?: (item: MediaItemProps) => React.ReactNode
    empty: React.ReactNode
}) {
    const [items, setItems] = useState<MediaItemProps[] | null>(null)
    const [count, setCount] = useState(0)
    const page = useRef(0)
    const pages = useRef(1)
    const busy = useRef(false)
    const sentinel = useRef<HTMLDivElement>(null)

    useEffect(() => {
        async function more() {
            if (busy.current || page.current >= pages.current) return
            busy.current = true
            const data = await fetchPage(page.current + 1)
            page.current++
            pages.current = Math.min(data?.total_pages ?? 0, 500)
            setCount(data?.total_results ?? 0)
            setItems((prev) => {
                const seen = new Set(prev?.map((i) => i.id))
                return [...(prev ?? []), ...(data?.results ?? []).filter((i) => !seen.has(i.id))]
            })
            busy.current = false
        }
        const io = new IntersectionObserver(
            (e) => {
                if (e[0].isIntersecting) more()
            },
            { rootMargin: '800px' },
        )
        if (sentinel.current) io.observe(sentinel.current)
        return () => io.disconnect()
    }, [fetchPage, items?.length])

    if (items?.length === 0) return <Empty>{empty}</Empty>
    return (
        <>
            <Toolbar>{items ? plural(count, noun) : ' '}</Toolbar>
            {items && <PosterGrid items={items} sub={sub} />}
            {page.current < pages.current && (
                <div ref={sentinel} className={items ? 'mt-5 sm:mt-7' : ''}>
                    <SkeletonTiles count={items ? 6 : 12} />
                </div>
            )}
        </>
    )
}
