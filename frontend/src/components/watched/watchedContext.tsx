'use client'

import { getWatchedById, removeMedia, updateWatched } from '@/utils/queries'
import { useMediaState } from '@/components/watched/mediaStateContext'
import { airedIn, saveTicks, ticksOf, type Ticks } from '@/utils/continueWatching'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

type WatchedContextValue = {
    watched: WatchedProps | null
    airedEpisodeCount: (season: number) => number
    isWatched: (season: number, episode: number) => boolean
    watchedCount: (season: number) => number
    setEpisode: (season: number, episode: number, on: boolean) => void
    setSeason: (season: number, on: boolean) => void
}

const WatchedContext = createContext<WatchedContextValue | null>(null)

export function useWatched() {
    return useContext(WatchedContext)
}

export function WatchedProvider({ show, children }: { show: ShowDetailsProps; children: ReactNode }) {
    const ms = useMediaState()
    const [watched, setWatched] = useState<WatchedProps | null>(null)

    useEffect(() => {
        getWatchedById(show.id).then(({ data, error }) => {
            if (error) console.error(error)
            setWatched(data ?? null)
        })
    }, [show.id])

    useEffect(() => {
        if (!watched) return
        if (show.number_of_seasons === watched.total_seasons && show.status === watched.show_status) return
        updateWatched(show.id, { totalSeasons: show.number_of_seasons || 0, showStatus: show.status || '' }).then(({ error }) => {
            if (error) console.error(error)
            else setWatched((prev) => prev && { ...prev, total_seasons: show.number_of_seasons, show_status: show.status })
        })
    }, [watched?.id, show.number_of_seasons, show.status, show.id])

    const ticks: Ticks = watched ? ticksOf({ show, watched }) : new Map()
    const aired = (s: number) => airedIn(show, s)

    async function commit(next: Ticks) {
        const prev = watched
        const firstTick = !prev
        setWatched({
            ...(prev ?? { id: 0, tmdb_id: show.id, type: 'show', added_at: '', name: show.name, watched_seasons: [] }),
            episodes: Object.fromEntries([...next].map(([s, eps]) => [String(s), [...eps]])),
        })
        const { data, error } = await saveTicks(show, next)
        if (error) {
            console.error(error)
            setWatched(prev)
            return
        }
        setWatched(data)
        ms?.setWatched(show.id, !!data)
        if (firstTick && data && ms?.listId && ms.isListed(show.id) && !(await removeMedia(show.id, ms.listId)).error) ms.setListed(show.id, false)
    }

    function setEpisode(season: number, episode: number, on: boolean) {
        const next = new Map(ticks)
        const eps = new Set(next.get(season))
        if (on) eps.add(episode)
        else eps.delete(episode)
        next.set(season, eps)
        commit(next)
    }

    function setSeason(season: number, on: boolean) {
        const next = new Map(ticks)
        next.set(season, on ? new Set(Array.from({ length: aired(season) }, (_, i) => i + 1)) : new Set())
        commit(next)
    }

    return (
        <WatchedContext.Provider
            value={{
                watched,
                airedEpisodeCount: aired,
                isWatched: (s, e) => ticks.get(s)?.has(e) ?? false,
                watchedCount: (s) => [...(ticks.get(s) ?? [])].filter((e) => e <= aired(s)).length,
                setEpisode,
                setSeason,
            }}
        >
            {children}
        </WatchedContext.Provider>
    )
}
