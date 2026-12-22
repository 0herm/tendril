'use client'

import Link from 'next/link'
import { useId, useState } from 'react'
import { ListPlus } from 'lucide-react'
import { Button } from '@/ui/button'
import { addMedia, getLists, removeMedia } from '@/utils/queries'

export default function SaveToList({ tmdbId, mediaType }: { tmdbId: number; mediaType: MediaType }) {
    const id = useId()
    const [lists, setLists] = useState<UserList[] | null>(null)

    async function load(e: React.SyntheticEvent) {
        if ((e.nativeEvent as ToggleEvent).newState !== 'open') return
        setLists((await getLists()).data ?? [])
    }

    async function toggle(list: UserList, on: boolean) {
        const { error } = on ? await addMedia(tmdbId, mediaType, list.id) : await removeMedia(tmdbId, list.id)
        if (error) {
            console.error(error)
            return
        }
        setLists(
            (ls) =>
                ls?.map((l) =>
                    l.id !== list.id
                        ? l
                        : {
                              ...l,
                              items: on ? [...l.items, { tmdb_id: tmdbId, type: mediaType }] : l.items.filter((i) => i.tmdb_id !== tmdbId),
                          },
                ) ?? null,
        )
    }

    return (
        <>
            <Button variant='glass' size='round' popoverTarget={id} aria-label='Save to list' data-tip='Save to list'>
                <ListPlus className='size-[18px]' />
            </Button>
            <div
                id={id}
                popover='auto'
                onToggle={load}
                className='w-72 max-w-[calc(100vw-2rem)] p-1.5 rounded-[14px] bg-surface-2 text-foreground shadow-modal backdrop:bg-black/40'
            >
                <p className='px-3 pt-2 pb-1 label'>Save to list</p>
                {lists?.map((l) => {
                    const on = l.items.some((i) => i.tmdb_id === tmdbId)
                    return (
                        <label key={l.id} className='flex items-center gap-3 px-3 py-2.5 rounded-[9px] hover:bg-surface-3 cursor-pointer'>
                            <input type='checkbox' checked={on} onChange={(e) => toggle(l, e.target.checked)} className='size-4 accent-brand' />
                            <span className='truncate text-[15px]'>{l.name}</span>
                        </label>
                    )
                })}
                {lists?.length === 0 && <p className='px-3 py-2 text-sm text-muted-foreground'>No lists yet.</p>}
                <Link href='/library/lists' className='block px-3 py-2.5 rounded-[9px] text-[15px] text-subtle-foreground hover:bg-surface-3'>
                    New list…
                </Link>
            </div>
        </>
    )
}
