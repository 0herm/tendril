'use client'

import { useState } from 'react'
import MediaCard from '@/components/media/mediaCard'
import SectionHeading from '@/components/media/sectionHeading'
import { Segmented } from '@/ui/segmented'
import { useMediaState } from '@/components/watched/mediaStateContext'

type SectionProps = {
    title: React.ReactNode
    items: MediaListProps | MediaItemProps[] | null
    type?: MediaType
    ranked?: boolean
    action?: React.ReactNode
    progressMap?: Map<number, number>
    filterable?: boolean
}

function hasStreamingMatch(item: MediaItemProps, providerIds: number[], region: string): boolean {
    if (!('watch/providers' in item)) return false
    const wp = item['watch/providers'] as WatchProviders
    const flatrate = wp?.results?.[region]?.flatrate ?? []
    return flatrate.some(p => providerIds.includes(p.provider_id))
}

export default function MediaSection({ title, items, type, ranked, action, progressMap, filterable }: SectionProps) {
    const ms = useMediaState()
    const streamingProviders = ms?.streamingProviders ?? []
    const region = ms?.region ?? 'GB'
    const canFilter = filterable && streamingProviders.length > 0

    const [filterStreaming, setFilterStreaming] = useState(false)

    const all = Array.isArray(items) ? items : (items?.results ?? [])
    const sliced = ranked ? all.slice(0, 10) : all
    const results = canFilter && filterStreaming
        ? sliced.filter(item => hasStreamingMatch(item, streamingProviders, region))
        : sliced

    if (!canFilter && sliced.length === 0) return null
    if (canFilter && !filterStreaming && sliced.length === 0) return null

    const filterToggle = canFilter ? (
        <button
            onClick={() => setFilterStreaming(f => !f)}
            className={`flex items-center gap-1.5 text-[10px] font-semibold px-2 py-1 rounded-lg transition-colors ${
                filterStreaming
                    ? 'bg-brand/15 text-brand'
                    : 'text-muted-foreground hover:bg-white/5'
            }`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${filterStreaming ? 'bg-brand' : 'bg-muted-foreground'}`} />
            My services
        </button>
    ) : null

    return (
        <section className='flex flex-col gap-3'>
            <SectionHeading
                action={(action || filterToggle) ? (
                    <div className='flex items-center gap-2'>{action}{filterToggle}</div>
                ) : undefined}
            >
                {title}
            </SectionHeading>
            {results.length === 0 ? (
                <p className='text-xs text-muted-foreground py-2'>
                    None of these are on your streaming services.
                </p>
            ) : (
                <div
                    className={
                        'flex flex-row gap-3 -mx-5 sm:-mx-6 px-5 sm:px-6 pb-1 overflow-x-auto overscroll-x-contain noscroll ' +
                        `snap-x snap-mandatory scroll-px-5 sm:scroll-px-6 ${ranked ? 'pt-2' : 'pt-px'}`
                    }
                >
                    {results.map((item, index) => (
                        <div
                            key={`${item.id}-${index}`}
                            className={`shrink-0 relative snap-start${!ranked ? ' w-[clamp(7.5rem,20vw,11rem)]' : ''}`}
                            style={ranked ? { width: 'clamp(10rem, calc(20vw + 2.5rem), 13.5rem)' } : undefined}
                        >
                            {ranked && (
                                <span
                                    aria-hidden
                                    className={
                                        'absolute -left-1 bottom-0 z-10 text-[7.5rem] font-black leading-[0.74] tracking-[-0.08em] text-background ' +
                                        'select-none pointer-events-none [-webkit-text-stroke:2px_oklch(1_0_0/0.4)]'
                                    }
                                >
                                    {index + 1}
                                </span>
                            )}
                            <div className={ranked ? 'ml-10 relative z-20' : ''}>
                                <MediaCard item={item} type={type} progress={progressMap?.get(item.id)} />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    )
}

export function PairedSection({ title, movies, shows }: {
    title: string
    movies: MediaListProps | null | undefined
    shows: MediaListProps | null | undefined
}) {
    const [kind, setKind] = useState<'movie' | 'show'>('movie')
    if (!movies?.results?.length || !shows?.results?.length) {
        const only = movies?.results?.length ? movies : shows
        return <MediaSection title={title} type={only === movies ? 'movie' : 'show'} items={only ?? null} />
    }
    return (
        <MediaSection
            key={kind}
            title={title}
            type={kind}
            items={(kind === 'movie' ? movies : shows) ?? null}
            action={
                <Segmented
                    value={kind}
                    onChange={setKind}
                    options={[{ value: 'movie', label: 'Movies' }, { value: 'show', label: 'Shows' }]}
                />
            }
        />
    )
}
