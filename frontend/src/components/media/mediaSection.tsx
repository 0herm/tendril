'use client'

import { useState } from 'react'
import MediaCard from '@/components/media/mediaCard'
import SectionHeading from '@/components/media/sectionHeading'
import { Rail } from '@/ui/rail'
import { Segmented } from '@/ui/segmented'
import { useMediaState } from '@/components/watched/mediaStateContext'

type SectionProps = {
    title: React.ReactNode
    items: MediaListProps | MediaItemProps[] | null
    type?: MediaType
    ranked?: boolean
    action?: React.ReactNode
    href?: string
    filterable?: boolean
    sub?: (item: MediaItemProps) => React.ReactNode
}

function hasStreamingMatch(item: MediaItemProps, providerIds: number[], region: string): boolean {
    if (!('watch/providers' in item)) return false
    const wp = item['watch/providers'] as WatchProviders
    const flatrate = wp?.results?.[region]?.flatrate ?? []
    return flatrate.some((p) => providerIds.includes(p.provider_id))
}

export function ServicesToggle({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
    return (
        <button
            type='button'
            onClick={() => onChange(!on)}
            aria-pressed={on}
            title='Only titles on your streaming services'
            className={
                'inline-flex items-center gap-[7px] py-1 text-[13px] font-medium whitespace-nowrap cursor-pointer ' +
                (on ? 'text-foreground' : 'text-muted-foreground hover:text-subtle-foreground')
            }
        >
            <span className={`size-2 rounded-full ${on ? 'bg-brand' : 'ring-[1.5px] ring-inset ring-current'}`} />
            My services
        </button>
    )
}

export default function MediaSection({ title, items, type, ranked, action, href, filterable, sub }: SectionProps) {
    const ms = useMediaState()
    const streamingProviders = ms?.streamingProviders ?? []
    const region = ms?.region ?? 'GB'
    const canFilter = filterable && streamingProviders.length > 0

    const [filterStreaming, setFilterStreaming] = useState(false)

    const all = Array.isArray(items) ? items : (items?.results ?? [])
    const sliced = ranked ? all.slice(0, 10) : all
    const results = canFilter && filterStreaming ? sliced.filter((item) => hasStreamingMatch(item, streamingProviders, region)) : sliced

    if (sliced.length === 0) return null

    const filterToggle = canFilter ? <ServicesToggle on={filterStreaming} onChange={setFilterStreaming} /> : null

    return (
        <section className='flex flex-col gap-3.5 sm:gap-4.5'>
            <SectionHeading
                href={href}
                action={
                    action || filterToggle ? (
                        <>
                            {action}
                            {filterToggle}
                        </>
                    ) : undefined
                }
            >
                {title}
            </SectionHeading>
            {results.length === 0 ? (
                <p className='text-sm text-muted-foreground'>Nothing here on your services.</p>
            ) : (
                <Rail>
                    {results.map((item, index) =>
                        ranked ? (
                            <div key={`${item.id}-${index}`} className='flex items-end w-[166px] sm:w-[222px]'>
                                <b
                                    aria-hidden
                                    className={
                                        'font-display font-bold [font-stretch:90%] text-[92px] sm:text-[128px] leading-[0.8] tracking-[-0.07em] ' +
                                        'text-background [-webkit-text-stroke:1.5px_oklch(1_0_0/0.32)] -mr-2.5 sm:-mr-3.5 pb-[42px] sm:pb-[52px] select-none'
                                    }
                                >
                                    {index + 1}
                                </b>
                                <div className='relative z-1 shrink-0 w-[116px] sm:w-[150px]'>
                                    <MediaCard item={item} type={type} />
                                </div>
                            </div>
                        ) : (
                            <div key={`${item.id}-${index}`} className='w-[124px] sm:w-[168px]'>
                                <MediaCard item={item} type={type} sub={sub?.(item)} />
                            </div>
                        ),
                    )}
                </Rail>
            )}
        </section>
    )
}

export function PairedSection({
    title,
    movies,
    shows,
    browse,
}: {
    title: string
    browse?: [string, string]
    movies: MediaListProps | null | undefined
    shows: MediaListProps | null | undefined
}) {
    const [picked, setKind] = useState<'movie' | 'show'>('movie')
    const both = !!movies?.results?.length && !!shows?.results?.length
    const kind = both ? picked : movies?.results?.length ? 'movie' : 'show'
    return (
        <MediaSection
            key={kind}
            title={title}
            type={kind}
            items={(kind === 'movie' ? movies : shows) ?? null}
            href={browse && `/browse?list=${browse[kind === 'movie' ? 0 : 1]}`}
            action={
                both && (
                    <Segmented
                        value={kind}
                        onChange={setKind}
                        options={[
                            { value: 'movie', label: 'Movies' },
                            { value: 'show', label: 'Shows' },
                        ]}
                    />
                )
            }
        />
    )
}
