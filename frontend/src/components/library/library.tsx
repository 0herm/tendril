'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import MediaCard from '@/components/media/mediaCard'
import { buttonClasses } from '@/ui/button'
import { createList } from '@/utils/queries'
import type { ListPreview } from '@/utils/library'

import { displayTitle, plural } from '@/utils/format'

export function PageHead({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) {
    return (
        <div className='flex flex-wrap items-center gap-x-4 gap-y-3 pb-4.5 sm:pb-8'>
            <h1 className='page-title mr-auto min-w-0 wrap-anywhere'>{title}</h1>
            {children}
        </div>
    )
}

export function Toolbar({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
    return (
        <div className='flex items-center justify-between gap-4 mb-5.5 min-h-6 text-sm text-muted-foreground'>
            <span>{children}</span>
            {actions && <div className='flex gap-5 font-semibold text-foreground'>{actions}</div>}
        </div>
    )
}

export function Empty({ children, cta }: { children: React.ReactNode; cta?: { href: string; label: string } }) {
    return (
        <div className='my-2 px-6 py-10 rounded-2xl bg-surface-1 text-subtle-foreground text-center'>
            <p className='mx-auto max-w-[46ch]'>{children}</p>
            {cta && (
                <Link href={cta.href} className={buttonClasses('glass', 'sm', 'mt-4')}>
                    {cta.label}
                </Link>
            )}
        </div>
    )
}

const GRID = 'grid grid-cols-3 gap-x-2.5 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(150px,1fr))] sm:gap-x-4 sm:gap-y-7'

export const SkeletonTiles = ({ count = 12 }: { count?: number }) => (
    <div className={GRID}>
        {Array.from({ length: count }, (_, i) => (
            <div key={i} className='aspect-2/3 rounded-lg bg-muted animate-pulse' />
        ))}
    </div>
)

export function PosterGrid({ items, sub, onRemove }: { items: MediaItemProps[]; sub?: (item: MediaItemProps) => React.ReactNode; onRemove?: (item: MediaItemProps) => void }) {
    return (
        <div className={GRID}>
            {items.map((item) => (
                <div key={item.id} className='relative min-w-0'>
                    <MediaCard item={item} sub={sub?.(item)} />
                    {onRemove && (
                        <button
                            type='button'
                            onClick={() => onRemove(item)}
                            aria-label={`Remove ${displayTitle(item)}`}
                            className={
                                'absolute z-3 top-2 right-2 grid place-items-center size-[30px] rounded-full cursor-pointer backdrop-blur-md ' +
                                'bg-[oklch(0.12_0_0/0.78)] shadow-[inset_0_0_0_1px_oklch(1_0_0/0.22)] hover:bg-destructive'
                            }
                        >
                            <X className='size-3.5' strokeWidth={2.5} />
                        </button>
                    )}
                </div>
            ))}
        </div>
    )
}

export function ListsGrid({ initial }: { initial: ListPreview[] }) {
    const [lists, setLists] = useState(initial)
    const [naming, setNaming] = useState(false)
    const [error, setError] = useState('')

    async function create(form: FormData) {
        const { data, error } = await createList(String(form.get('name') ?? ''))
        if (!data) {
            setError(error ?? 'Could not create the list')
            return
        }
        setLists((l) => [{ id: data.id, name: data.name, count: 0, images: [] }, ...l])
        setNaming(false)
        setError('')
    }

    const tile = 'block aspect-4/3 rounded-[14px] overflow-hidden'
    return (
        <div className='grid grid-cols-2 gap-3.5 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] sm:gap-5'>
            {naming ? (
                <form action={create} className='min-w-0'>
                    <div className={`${tile} grid place-items-center border-[1.5px] border-dashed border-white/40 p-4`}>
                        <div className='w-full flex flex-col items-center gap-3'>
                            <input
                                name='name'
                                autoFocus
                                required
                                maxLength={80}
                                placeholder='List name'
                                aria-label='List name'
                                onKeyDown={(e) => {
                                    if (e.key === 'Escape') setNaming(false)
                                }}
                                className='w-full h-10.5 px-3.5 rounded-[10px] bg-surface-2 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-brand'
                            />
                            <button className={buttonClasses('default', 'sm')}>Create</button>
                        </div>
                    </div>
                    <b className='block mt-2.5 font-semibold'>New list</b>
                    <small className={`text-[13px] ${error ? 'text-destructive' : 'text-muted-foreground'}`}>{error || 'Esc to cancel'}</small>
                </form>
            ) : (
                <button type='button' onClick={() => setNaming(true)} className='group min-w-0 text-left cursor-pointer'>
                    <span
                        className={
                            `${tile} grid place-items-center border-[1.5px] border-dashed border-white/18 text-muted-foreground ` +
                            'transition-colors group-hover:border-white/40 group-hover:text-foreground'
                        }
                    >
                        <Plus className='size-7' strokeWidth={1.5} />
                    </span>
                    <b className='block mt-2.5 font-semibold'>New list</b>
                    <small className='text-[13px] text-muted-foreground'>For a mood, a marathon or a friend</small>
                </button>
            )}
            {lists.map((l) => (
                <Link key={l.id} href={`/library/list?id=${l.id}`} className='group min-w-0'>
                    <span className={`${tile} grid grid-cols-2 grid-rows-2 gap-[3px] bg-surface-1 transition-transform duration-300 ease-out group-hover:-translate-y-[3px]`}>
                        {[0, 1, 2, 3].map((i) =>
                            l.images[i] ? (
                                <img key={i} src={l.images[i]} alt='' loading='lazy' className='size-full min-h-0 object-cover' />
                            ) : (
                                <span key={i} className='bg-surface-2' />
                            ),
                        )}
                    </span>
                    <b className='block mt-2.5 font-semibold truncate'>{l.name}</b>
                    <small className='text-[13px] text-muted-foreground'>{plural(l.count, 'title')}</small>
                </Link>
            ))}
        </div>
    )
}

export function GridSkeleton({ title }: { title: string }) {
    return (
        <>
            <PageHead title={title} />
            <SkeletonTiles />
        </>
    )
}

export function Group({ title, footer, children }: { title?: string; footer?: string; children: React.ReactNode }) {
    return (
        <section className='flex flex-col gap-2.5'>
            {title && <h2 className='display text-lg leading-[1.2]'>{title}</h2>}
            <div className='rounded-2xl bg-surface-1 overflow-hidden divide-y divide-border'>{children}</div>
            {footer && <p className='text-[13px] leading-snug text-muted-foreground'>{footer}</p>}
        </section>
    )
}

export type Saving = 'saved' | 'error' | undefined

export const ROW = 'relative flex items-center gap-4 px-4 py-3 min-h-[3.25rem]'

export function RowText({ label, hint, state }: { label: string; hint: string; state?: Saving }) {
    return (
        <span className='flex-1 min-w-0 flex flex-col gap-0.5'>
            <span className='text-[15px]'>{label}</span>
            <span className={`text-[13px] leading-snug ${state === 'saved' ? 'text-brand' : state === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>
                {state === 'saved' ? 'Saved' : state === 'error' ? 'Couldn’t save. Try again.' : hint}
            </span>
        </span>
    )
}

export function SwitchRow({ label, hint, checked, onChange, state }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void; state?: Saving }) {
    return (
        <label className={`${ROW} cursor-pointer select-none hover:bg-white/4`}>
            <RowText label={label} hint={hint} state={state} />
            <button
                type='button'
                role='switch'
                aria-checked={checked}
                aria-label={label}
                onClick={() => onChange(!checked)}
                className={`relative w-11 h-[26px] shrink-0 rounded-full cursor-pointer transition-colors ${checked ? 'bg-brand' : 'bg-surface-3'}`}
            >
                <span className={`absolute top-[3px] left-[3px] size-5 rounded-full bg-foreground transition-transform duration-250 ${checked ? 'translate-x-[18px]' : ''}`} />
            </button>
        </label>
    )
}
