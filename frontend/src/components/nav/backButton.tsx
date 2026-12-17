'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { flagTransition } from '@/utils/viewTransition'

const btnCls = (className?: string) =>
    'flex items-center justify-center size-11 -ml-1.5 rounded-xl bg-transparent hover:bg-white/8 text-white/75 hover:text-foreground transition-colors shrink-0 ' +
    (className ?? '')


export default function BackButton({ className, style, fallback = '/' }: { className?: string; style?: React.CSSProperties; fallback?: string }) {
    const router = useRouter()
    const [origin, setOrigin] = useState<string | null>(null)

    useEffect(() => {
        setOrigin(sessionStorage.getItem('vt-origin'))
    }, [])

    if (origin) {
        return (
            <Link
                href={origin}
                prefetch={true}
                scroll={false}
                onClick={() => {
                    flagTransition('vt-back')
                    sessionStorage.removeItem('vt-origin')
                    sessionStorage.setItem('vt-restore-scroll', '1')
                }}
                aria-label='Go back'
                style={style}
                className={btnCls(className)}
            >
                <ArrowLeft className='h-4 w-4' />
            </Link>
        )
    }

    return (
        <button
            onClick={() => {
                if (window.history.length > 1) router.back()
                else router.push(fallback)
            }}
            aria-label='Go back'
            style={style}
            className={btnCls(className)}
        >
            <ArrowLeft className='h-4 w-4' />
        </button>
    )
}
