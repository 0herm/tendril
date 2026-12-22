'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useLoad } from '@/utils/useLoad'
import { deleteList, getLists, removeMedia, renameList } from '@/utils/queries'
import { detailsAll } from '@/utils/library'
import { MediaStateProvider, loadMediaState } from '@/components/watched/mediaStateContext'
import { Empty, GridSkeleton, PageHead, PosterGrid, Toolbar } from '@/components/library/library'
import { plural } from '@/utils/format'

function ListView({ list, initial }: { list: UserList; initial: (MovieDetailsProps | ShowDetailsProps)[] }) {
    const router = useRouter()
    const [name, setName] = useState(list.name)
    const [items, setItems] = useState(initial)
    const [editing, setEditing] = useState(false)
    const [renaming, setRenaming] = useState(false)

    async function rename(form: FormData) {
        const { data, error } = await renameList(list.id, String(form.get('name') ?? ''))
        if (error || !data) {
            console.error(error)
            return
        }
        setName(data.name)
        setRenaming(false)
    }

    async function remove() {
        if (!confirm(`Delete “${name}”? The titles stay on your other lists.`)) return
        const { error } = await deleteList(list.id)
        if (error) {
            console.error(error)
            return
        }
        router.replace('/library/lists')
    }

    async function unlist(item: MediaItemProps) {
        const { error } = await removeMedia(item.id, list.id)
        if (error) {
            console.error(error)
            return
        }
        setItems((xs) => xs.filter((x) => x.id !== item.id))
    }

    return (
        <>
            {renaming ? (
                <form action={rename} className='pb-4.5 sm:pb-8'>
                    <input
                        name='name'
                        defaultValue={name}
                        autoFocus
                        required
                        maxLength={80}
                        aria-label='List name'
                        onKeyDown={(e) => {
                            if (e.key === 'Escape') setRenaming(false)
                        }}
                        className='page-title w-full bg-transparent outline-none border-b border-border focus:border-brand'
                    />
                </form>
            ) : (
                <PageHead title={name} />
            )}
            <Toolbar
                actions={
                    <>
                        {editing && (
                            <button type='button' className='cursor-pointer' onClick={() => setRenaming(true)}>
                                Rename
                            </button>
                        )}
                        {editing && (
                            <button type='button' className='cursor-pointer text-destructive' onClick={remove}>
                                Delete list
                            </button>
                        )}
                        <button
                            type='button'
                            className='cursor-pointer'
                            onClick={() => {
                                setEditing((e) => !e)
                                setRenaming(false)
                            }}
                        >
                            {editing ? 'Done' : 'Edit'}
                        </button>
                    </>
                }
            >
                {plural(items.length, 'title')}
            </Toolbar>
            {items.length ? (
                <PosterGrid items={items} onRemove={editing ? unlist : undefined} />
            ) : (
                <Empty cta={{ href: '/discover', label: 'Browse Discover' }}>This list is empty. Use the list button on any title to add it here.</Empty>
            )}
        </>
    )
}

async function renderPage(id: number) {
    const [lists, ms] = await Promise.all([getLists(), loadMediaState()])
    const list = lists.data?.find((l) => l.id === id)
    if (!list) return <Empty cta={{ href: '/library/lists', label: 'All lists' }}>That list doesn’t exist any more.</Empty>
    return (
        <MediaStateProvider state={ms}>
            <ListView list={list} initial={await detailsAll(list.items)} />
        </MediaStateProvider>
    )
}

export default function Page() {
    const id = Number(useSearchParams().get('id'))
    return useLoad(`library-list:${id}`, () => renderPage(id)) ?? <GridSkeleton title='List' />
}
