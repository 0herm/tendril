'use client'

import { Check, Eye } from 'lucide-react'
import { Button } from '@/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/ui/dialog'
import { addWatched, getWatchedById, removeWatched, removeMedia } from '@/utils/queries'
import { useWatched } from '@/components/watched/watchedContext'
import { useMediaState } from '@/components/watched/mediaStateContext'
import { WatchedSeasonsBody } from '@/components/watched/watchedSeasonsDialog'
import { useEffect, useState } from 'react'

type ListToolProps = {
    tmdbID: number
    mediaType: MediaType
    media: MovieDetailsProps | ShowDetailsProps
}

export default function WatchedTool({ tmdbID, mediaType, media }: ListToolProps) {
    const ctx = useWatched()
    const ms = useMediaState()
    const [seen, setSeen] = useState<WatchedProps | null>(null)

    useEffect(() => {
        if (mediaType !== 'movie') return
        getWatchedById(tmdbID).then(({ data, error }) => {
            if (error) console.error(error)
            setSeen(data ?? null)
        })
    }, [mediaType, tmdbID])

    async function handleToggleMovie() {
        const title = (media as MovieDetailsProps).title
        if (seen) {
            const { data, error } = await removeWatched(tmdbID)
            if (error) { console.error(error); return }
            if (data) setSeen(null)
        } else {
            const { data, error } = await addWatched(tmdbID, mediaType, title)
            if (error) { console.error(error); return }
            if (data) {
                setSeen(data)
                if (ms?.listId) {
                    const { error: removeErr } = await removeMedia(tmdbID, ms.listId)
                    if (removeErr) console.error(removeErr)
                }
            }
        }
    }

    if (mediaType === 'movie') {
        return (
            <Button variant={seen ? 'default' : 'glass'} size='pill' onClick={handleToggleMovie} aria-pressed={!!seen}>
                {seen ? <><Check className='size-4' />Watched</> : <><Eye className='size-4' />Mark watched</>}
            </Button>
        )
    }

    if (!ctx) return null

    return (
        <Dialog>
            <DialogTrigger asChild>
                <Button variant={ctx.allWatched ? 'default' : 'glass'} size='pill'>
                    {ctx.allWatched ? <><Check className='size-4' />Watched</> : <><Eye className='size-4' />Seasons</>}
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Watched Seasons</DialogTitle>
                    <DialogDescription>Select the seasons you have watched.</DialogDescription>
                </DialogHeader>
                <WatchedSeasonsBody />
            </DialogContent>
        </Dialog>
    )
}
