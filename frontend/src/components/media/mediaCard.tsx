'use client'

import Image from 'next/image'
import config from '@config'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, Plus } from 'lucide-react'
import { useRef, useLayoutEffect } from 'react'
import { addMedia, removeMedia } from '@/utils/queries'
import { useAppSettings } from '@/utils/settings'
import { displayTitle } from '@/utils/format'
import { useMediaState } from '@/components/watched/mediaStateContext'
import { armSharedElement, rememberOrigin } from '@/utils/viewTransition'

function armPoster(el: HTMLElement) {
    document.querySelectorAll<HTMLElement>('.vt-poster-hero').forEach((hero) => {
        if (hero !== el) hero.style.viewTransitionName = 'none'
    })
    armSharedElement('active-poster', el)
}

interface MediaCardProps {
    item: MediaItemProps
    type?: MediaType
    sub?: React.ReactNode
}

export default function MediaCard({ item, type, sub }: MediaCardProps) {
    const router = useRouter()
    const ms = useMediaState()
    const mediaType: MediaType = type ?? ('first_air_date' in item || item.media_type === 'tv' ? 'show' : 'movie')
    const listId = ms?.listId
    const href = `/${mediaType}?id=${item.id}`
    const prefetched = useRef(false)

    function prefetchOnce() {
        if (prefetched.current) return
        prefetched.current = true
        router.prefetch(href)
    }

    const title = displayTitle(item, useAppSettings()?.original_title)

    const inList = ms?.isListed(item.id) ?? false
    const watched = ms?.isWatched(item.id) ?? false

    const posterRef = useRef<HTMLDivElement>(null)

    useLayoutEffect(() => {
        const key = sessionStorage.getItem('vt-poster-id')
        if (!key || !posterRef.current) return
        const origin = sessionStorage.getItem('vt-origin')
        if (origin && origin !== window.location.pathname + window.location.search) return
        const [id, index] = key.split(':')
        if (id !== String(item.id)) return
        const nodes = document.querySelectorAll(`[data-vt-id="${id}"]`)
        if (nodes[Number(index)] !== posterRef.current) return
        armPoster(posterRef.current)
        sessionStorage.removeItem('vt-poster-id')
    }, [item.id])

    function armTransition() {
        if (!posterRef.current) return
        sessionStorage.setItem('vt-hero', JSON.stringify({ backdrop: item.backdrop_path ?? '', title }))
        armPoster(posterRef.current)
        const nodes = document.querySelectorAll(`[data-vt-id="${item.id}"]`)
        const index = Array.prototype.indexOf.call(nodes, posterRef.current)
        rememberOrigin('poster', `${item.id}:${index}`)
    }

    async function toggleList() {
        if (!listId) return
        const next = !inList
        const { data, error } = next ? await addMedia(item.id, mediaType, listId) : await removeMedia(item.id, listId)
        if (error) {
            console.error(error)
            return
        }
        if (data) ms?.setListed(item.id, next)
    }

    return (
        <div className='group relative w-full'>
            <Link href={href} className='block' onClick={armTransition} onPointerDown={prefetchOnce} onTouchStart={prefetchOnce}>
                <div
                    ref={posterRef}
                    data-vt-id={item.id}
                    className={
                        'relative aspect-2/3 w-full overflow-hidden rounded-lg bg-surface-2 transition-[translate,box-shadow] duration-350 ease-out ' +
                        'group-hover:-translate-y-1 group-hover:shadow-[0_18px_40px_-16px_#000] ' +
                        'after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-border after:pointer-events-none'
                    }
                >
                    {item.poster_path ? (
                        <Image src={`${config.url.POSTER_URL}${item.poster_path}`} alt='' fill className='object-cover' />
                    ) : (
                        <div
                            className={
                                'absolute inset-0 grid place-items-center p-3 text-center display font-[650] text-[15px] leading-tight ' +
                                'text-muted-foreground bg-linear-160 from-surface-3 to-surface-1'
                            }
                        >
                            {title}
                        </div>
                    )}
                    {watched && (
                        <span title='Watched' className='absolute z-1 right-2 bottom-2 grid place-items-center size-6 rounded-full bg-brand text-brand-foreground'>
                            <Check className='size-3.5' strokeWidth={3} />
                        </span>
                    )}
                </div>
                <div className='mt-3 text-sm font-medium leading-[1.3] truncate'>{title}</div>
                {sub && <div className='mt-0.5 text-[13px] text-muted-foreground truncate'>{sub}</div>}
            </Link>
            {listId && (
                <button
                    type='button'
                    onClick={toggleList}
                    aria-pressed={inList}
                    aria-label={`${inList ? 'Remove from' : 'Add to'} watchlist: ${title}`}
                    title={inList ? 'On your watchlist' : 'Add to watchlist'}
                    className={
                        'absolute z-2 top-2 right-2 size-8 rounded-full hidden sm:grid place-items-center backdrop-blur-md cursor-pointer ' +
                        'opacity-0 scale-85 group-hover:opacity-100 group-hover:scale-100 focus-visible:opacity-100 focus-visible:scale-100 ' +
                        'transition-[opacity,scale,background-color] duration-200 ' +
                        (inList ? 'bg-brand text-brand-foreground' : 'bg-[oklch(0.12_0_0/0.72)] text-foreground')
                    }
                >
                    {inList ? <Check className='size-4' /> : <Plus className='size-4' />}
                </button>
            )}
        </div>
    )
}
