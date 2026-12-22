'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import { getAllWatched, getDefaultListState } from '@/utils/queries'
import { getAppSettings } from '@/utils/settings'

type MediaStateValue = {
    listId: number | undefined
    streamingProviders: number[]
    region: string
    isWatched: (id: number) => boolean
    isListed: (id: number) => boolean
    setWatched: (id: number, on: boolean) => void
    setListed: (id: number, on: boolean) => void
}

const MediaStateContext = createContext<MediaStateValue | null>(null)

export function useMediaState() {
    return useContext(MediaStateContext)
}

export async function loadMediaState() {
    const [list, watched, settings] = await Promise.all([getDefaultListState(), getAllWatched(), getAppSettings()])
    return { list, watched: watched.data ?? [], settings }
}

export type MediaState = Awaited<ReturnType<typeof loadMediaState>>

export function MediaStateProvider({ state, hideWatched, children }: { state: MediaState; hideWatched?: boolean; children: ReactNode }) {
    const [watchedSet, setWatchedSet] = useState(() => new Set(hideWatched ? [] : state.watched.map((w) => w.tmdb_id)))
    const [listedSet, setListedSet] = useState(() => new Set(state.list.listedIds))

    function setWatched(id: number, on: boolean) {
        setWatchedSet((prev) => {
            const s = new Set(prev)
            if (on) s.add(id)
            else s.delete(id)
            return s
        })
    }

    function setListed(id: number, on: boolean) {
        setListedSet((prev) => {
            const s = new Set(prev)
            if (on) s.add(id)
            else s.delete(id)
            return s
        })
    }

    return (
        <MediaStateContext.Provider
            value={{
                listId: state.list.listId,
                streamingProviders: state.settings.streaming_providers ?? [],
                region: state.settings.region,
                isWatched: (id) => watchedSet.has(id),
                isListed: (id) => listedSet.has(id),
                setWatched,
                setListed,
            }}
        >
            {children}
        </MediaStateContext.Provider>
    )
}
