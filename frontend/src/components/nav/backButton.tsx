'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { flagTransition } from '@/utils/viewTransition'
import { parentOf } from '@/utils/routes'

const cls = (className = '') =>
    'grid place-items-center size-9 sm:size-[38px] rounded-full shrink-0 bg-white/8 hover:bg-white/15 text-foreground ' +
    '[[data-transparent]_&]:bg-black/40 [[data-transparent]_&]:backdrop-blur-md ' + className

function canGoBack() {
    const nav = (window as { navigation?: { canGoBack?: boolean } }).navigation
    return nav?.canGoBack ?? window.history.length > 1
}

export default function BackButton({ className }: { className?: string }) {
    const router = useRouter()
    const pathname = usePathname()
    const [origin, setOrigin] = useState<string | null>(null)

    useEffect(() => {
        setOrigin(pathname === '/movie' || pathname === '/show' ? sessionStorage.getItem('vt-origin') : null)
    }, [pathname])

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
                aria-label='Back'
                className={cls(className)}
            >
                <ArrowLeft className='size-[18px]' />
            </Link>
        )
    }

    return (
        <button
            type='button'
            onClick={() => canGoBack() ? router.back() : router.push(parentOf(pathname))}
            aria-label='Back'
            className={cls(className) + ' cursor-pointer'}
        >
            <ArrowLeft className='size-[18px]' />
        </button>
    )
}
