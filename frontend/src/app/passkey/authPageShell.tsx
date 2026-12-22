'use client'

import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Clapperboard, KeyRound } from 'lucide-react'
import { buttonClasses } from '@/ui/button'
import { getSignInPosters } from '@/utils/auth'
import { tmdbImg } from '@/utils/format'

export function PasskeyButton({ onClick, loading, children }: { onClick: () => void; loading: boolean; children: ReactNode }) {
    return (
        <button
            type='button'
            onClick={onClick}
            disabled={loading}
            className={buttonClasses('default', 'default', 'w-full bg-brand! text-brand-foreground! hover:bg-brand-dim! active:bg-brand-dimmer!')}
        >
            <KeyRound className='size-[18px]' />
            {children}
        </button>
    )
}

function Mosaic() {
    const [posters, setPosters] = useState<string[]>([])
    useEffect(() => {
        getSignInPosters().then(setPosters)
    }, [])
    if (!posters.length) return null
    const tiles = Array.from({ length: 64 }, (_, i) => posters[i % posters.length])
    return (
        <div
            aria-hidden
            className={
                'absolute -inset-[10%] grid grid-cols-4 sm:grid-cols-8 gap-3.5 opacity-50 rotate-[-8deg] ' + 'motion-safe:animate-[mosaic-rise_60s_linear_infinite_alternate]'
            }
        >
            {tiles.map((p, i) => (
                <img key={i} src={tmdbImg(p, 'w185')} alt='' className='w-full aspect-2/3 object-cover rounded-[10px]' />
            ))}
        </div>
    )
}

export default function AuthPageShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
    return (
        <div className='absolute inset-0 grid place-items-center px-5 py-10 overflow-hidden'>
            <Mosaic />
            <div
                aria-hidden
                className='absolute inset-0'
                style={{
                    background: 'radial-gradient(farthest-side at 50% 50%, oklch(0.09 0 0 / 0.95) 25%, oklch(0.09 0 0 / 0.7) 60%, oklch(0.09 0 0 / 0.45))',
                }}
            />
            <div className='relative z-1 w-full max-w-[400px] text-center'>
                <Clapperboard className='size-[52px] mx-auto mb-4.5 text-brand' strokeWidth={1.75} />
                <h1 className='page-title text-[40px]! mb-2.5'>{title}</h1>
                <p className='mb-7 text-subtle-foreground'>{description}</p>
                <div className='flex flex-col gap-3'>{children}</div>
            </div>
        </div>
    )
}
