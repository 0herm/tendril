'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Shuffle } from 'lucide-react'
import { buttonClasses } from '@/ui/button'
import { getAllWatched } from '@/utils/queries'
import { getSurprisePool } from '@/utils/tmdbApi'
import { tmdbImg } from '@/utils/format'

type SurprisePick = { href: string; poster: string | null }

const random = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]

export async function discoverPool(kind: 'movies' | 'shows'): Promise<SurprisePick[]> {
    const type = kind === 'movies' ? 'movie' : 'tv'
    const [watched, ...pages] = await Promise.all([getAllWatched(), getSurprisePool(type, 1), getSurprisePool(type, 1 + Math.floor(Math.random() * 4))])
    const seen = new Set((watched.data ?? []).map((w) => w.tmdb_id))
    return pages
        .flatMap((p) => p.data?.results ?? [])
        .filter((t) => t.poster_path && !seen.has(t.id))
        .map((t) => ({ href: `/${type === 'movie' ? 'movie' : 'show'}?id=${t.id}`, poster: t.poster_path }))
}

export default function SurpriseMe({ load, className = buttonClasses('glass', 'sm') }: { load: () => Promise<SurprisePick[]> | SurprisePick[]; className?: string }) {
    const router = useRouter()
    const [poster, setPoster] = useState<string | null>(null)
    const [label, setLabel] = useState('Surprise me')

    async function go() {
        setLabel('Picking…')
        const pool = (await load()).filter((p) => p.poster)
        const pick = random(pool)
        if (!pick) {
            setLabel('Nothing left to pick')
            setTimeout(() => setLabel('Surprise me'), 2000)
            return
        }
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return router.push(pick.href)
        router.prefetch(pick.href)
        let i = 0
        const iv = setInterval(() => {
            setPoster((i < 9 ? random(pool) : pick).poster)
            if (++i > 9) {
                clearInterval(iv)
                setTimeout(() => router.push(pick.href), 380)
            }
        }, 85)
    }

    return (
        <button type='button' onClick={go} disabled={label !== 'Surprise me'} className={`${className} disabled:opacity-100!`}>
            {poster ? <img src={tmdbImg(poster, 'w92')} alt='' className='w-4 h-6 rounded-[3px] object-cover' /> : <Shuffle className='size-4' />}
            {label}
        </button>
    )
}
