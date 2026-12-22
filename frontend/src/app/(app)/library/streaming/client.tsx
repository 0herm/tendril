'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { updateUser } from '@/utils/queries'
import { forgetAppSettings } from '@/utils/settings'
import { countryName, plural, tmdbImg } from '@/utils/format'
import { PageHead } from '@/components/library/library'

export default function StreamingClient({ providers, saved, region }: { providers: WatchProvider[]; saved: number[]; region: string }) {
    const [picked, setPicked] = useState(saved)
    const [error, setError] = useState('')

    async function toggle(id: number) {
        const prev = picked
        const next = picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id]
        setPicked(next)
        const { error } = await updateUser({ streaming_providers: next })
        if (error) {
            setPicked(prev)
            setError('Couldn’t save that change. Try again.')
            return
        }
        setError('')
        forgetAppSettings()
    }

    return (
        <>
            <PageHead title='Streaming services'>
                <p className='w-full -mt-1 text-subtle-foreground'>
                    {plural(picked.length, 'service')} picked for {countryName(region)}. Rows with a My services switch can hide everything else.
                </p>
                {error && <p className='w-full text-sm text-destructive'>{error}</p>}
            </PageHead>
            <div className='grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-2.5'>
                {providers.map((p) => {
                    const on = picked.includes(p.provider_id)
                    return (
                        <button
                            key={p.provider_id}
                            type='button'
                            onClick={() => toggle(p.provider_id)}
                            aria-pressed={on}
                            className={
                                'relative flex items-center gap-3 p-2.5 rounded-[14px] text-left text-sm font-medium cursor-pointer transition-[background-color,box-shadow] ' +
                                (on ? 'bg-brand/12 shadow-[inset_0_0_0_1.5px_var(--brand)]' : 'bg-surface-1 hover:bg-surface-2')
                            }
                        >
                            <img src={tmdbImg(p.logo_path, 'w92')} alt='' loading='lazy' className='size-10 rounded-[10px] shrink-0' />
                            <span className='min-w-0 line-clamp-2'>{p.provider_name}</span>
                            {on && <Check className='ml-auto size-4 shrink-0 text-brand' strokeWidth={3} />}
                        </button>
                    )
                })}
            </div>
        </>
    )
}
