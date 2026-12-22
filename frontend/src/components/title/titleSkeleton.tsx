'use client'

import { useState } from 'react'
import { tmdbImg } from '@/utils/format'

export default function TitleSkeleton() {
    const [hero] = useState(() => {
        try {
            return JSON.parse(sessionStorage.getItem('vt-hero') ?? 'null') as { backdrop?: string; title?: string } | null
        } catch {
            return null
        }
    })
    return (
        <div data-full-bleed className='relative flex items-end sm:min-h-[min(760px,80vh)]'>
            <div className='absolute inset-x-0 top-0 h-[420px] sm:inset-0 sm:h-auto overflow-hidden'>
                {hero?.backdrop && <img src={tmdbImg(hero.backdrop, 'w1280')} alt='' className='size-full object-cover object-[center_20%]' />}
                <div className='absolute inset-0 bg-linear-to-t from-background via-background/55 to-transparent' />
            </div>
            <div className='relative w-full px-gx pt-[calc(var(--spacing-hh)+190px)] sm:pt-[calc(var(--spacing-hh)+48px)] pb-10'>
                {hero?.title ? (
                    <h1 className='display text-4xl sm:text-6xl leading-[0.98] tracking-[-0.035em]'>{hero.title}</h1>
                ) : (
                    <div className='h-12 w-72 max-w-full rounded-lg bg-muted animate-pulse' />
                )}
                <div className='mt-5 h-4 w-56 rounded bg-muted animate-pulse' />
                <div className='mt-7 h-11 w-64 rounded-full bg-muted animate-pulse' />
            </div>
        </div>
    )
}
