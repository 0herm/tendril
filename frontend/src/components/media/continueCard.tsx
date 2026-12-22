'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Check } from 'lucide-react'
import SectionHeading from '@/components/media/sectionHeading'
import { Rail } from '@/ui/rail'
import { markUpNext, withEpisode, type UpNext } from '@/utils/continueWatching'
import { daysUntil, formatRuntime, realEpisodeName, tmdbImg } from '@/utils/format'

export default function ContinueCard({ initial, className = '' }: { initial: UpNext; className?: string }) {
    const [u, setU] = useState<UpNext | null>(initial)
    const [busy, setBusy] = useState(false)
    if (!u) return null

    const href = `/show?id=${u.show.id}`
    const label = `S${u.season} E${u.episode}`
    const name = realEpisodeName(u.ep?.name)
    const still = u.ep?.still_path ?? u.show.backdrop_path
    const isNew = !!u.ep?.air_date && daysUntil(u.ep.air_date) > -8 && daysUntil(u.ep.air_date) <= 0

    async function mark() {
        if (!u || busy) return
        setBusy(true)
        const watched = await markUpNext(u)
        if (watched) setU(await withEpisode({ show: u.show, watched }))
        setBusy(false)
    }

    return (
        <article className={`group relative min-w-0 ${className}`}>
            <div className='relative transition-transform duration-350 ease-out group-hover:-translate-y-1'>
                <Link
                    href={href}
                    aria-label={`${u.show.name}, up next ${label}`}
                    className={
                        'relative block aspect-video rounded-[10px] overflow-hidden bg-surface-2 transition-shadow duration-350 ' +
                        'group-hover:shadow-[0_18px_40px_-16px_#000] ' +
                        'before:absolute before:inset-0 before:z-1 before:bg-linear-to-t before:from-black/70 before:to-transparent before:to-45% ' +
                        'after:absolute after:inset-0 after:z-1 after:rounded-[inherit] after:ring-1 after:ring-inset after:ring-border'
                    }
                >
                    {still ? (
                        <img src={tmdbImg(still, 'w780')} alt='' loading='lazy' className='size-full object-cover' />
                    ) : (
                        <span className='absolute inset-0 grid place-items-center display text-muted-foreground'>{u.show.name}</span>
                    )}
                    {isNew && <span className='absolute z-2 left-3 top-3 px-2 py-[3px] rounded-md bg-brand text-brand-foreground text-xs font-[650]'>New episode</span>}
                    <span
                        title={`Season ${u.season}: ${u.seasonWatched} of ${u.seasonAired} watched`}
                        className='absolute z-2 left-3.5 right-[58px] bottom-[25px] h-[3px] rounded-xs bg-white/25 overflow-hidden'
                    >
                        <i className='block h-full bg-foreground' style={{ width: `${(u.seasonWatched / u.seasonAired) * 100}%` }} />
                    </span>
                </Link>
                <button
                    type='button'
                    onClick={mark}
                    disabled={busy}
                    aria-label={`Mark ${label} of ${u.show.name} watched`}
                    title={`Mark ${label} watched`}
                    className={
                        'absolute z-3 right-2.5 bottom-2.5 grid place-items-center size-[34px] rounded-full cursor-pointer backdrop-blur-md ' +
                        'bg-black/35 text-foreground shadow-[inset_0_0_0_1.5px_oklch(1_0_0/0.75)] ' +
                        'transition-[scale,background-color,color,box-shadow] duration-200 ' +
                        'hover:bg-brand hover:text-brand-foreground hover:shadow-none hover:scale-106 disabled:opacity-60'
                    }
                >
                    <Check
                        strokeWidth={2.75}
                        className='size-4 opacity-80 sm:opacity-0 sm:group-hover:opacity-80 [button:hover>&]:opacity-100 [button:focus-visible>&]:opacity-80 transition-opacity'
                    />
                </button>
            </div>
            <div className='flex items-baseline gap-3 mt-3'>
                <Link href={href} className='min-w-0 truncate text-[15px] font-semibold'>
                    {u.show.name}
                </Link>
                {u.ep?.runtime ? <span className='ml-auto shrink-0 text-[13px] text-muted-foreground tabular-nums'>{formatRuntime(u.ep.runtime)}</span> : null}
            </div>
            <div className='mt-0.5 text-sm text-muted-foreground truncate' title={name}>
                {label}
                {name && ` · ${name}`}
            </div>
        </article>
    )
}

export function ContinueRail({ items, max = Infinity }: { items: UpNext[]; max?: number }) {
    if (!items.length) return null
    return (
        <section className='flex flex-col gap-3.5 sm:gap-4.5'>
            <SectionHeading href='/library/watching' linkLabel={`All ${items.length}`}>
                Continue watching
            </SectionHeading>
            <Rail>
                {items.slice(0, max).map((u) => (
                    <ContinueCard key={u.show.id} initial={u} className='w-[290px] sm:w-[384px]' />
                ))}
            </Rail>
        </section>
    )
}
