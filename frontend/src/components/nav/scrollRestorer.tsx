'use client'

import { useEffect, useLayoutEffect } from 'react'
import { usePathname } from 'next/navigation'
import { flagTransition } from '@/utils/viewTransition'

export default function ScrollRestorer() {
    const pathname = usePathname()

    useEffect(() => {
        const nav = (window as { navigation?: EventTarget & { currentEntry?: { index: number } } }).navigation
        if (!nav) return
        const onNavigate = (e: Event) => {
            const ev = e as Event & { navigationType: string; hasUAVisualTransition?: boolean; destination: { index: number } }
            if (ev.navigationType !== 'traverse') return
            if (ev.hasUAVisualTransition) flagTransition('vt-skip')
            else if (ev.destination.index < (nav.currentEntry?.index ?? 0)) flagTransition('vt-back')
        }
        nav.addEventListener('navigate', onNavigate)
        return () => nav.removeEventListener('navigate', onNavigate)
    }, [])

    useLayoutEffect(() => {
        if (sessionStorage.getItem('vt-restore-scroll')) {
            sessionStorage.removeItem('vt-restore-scroll')
            const y = Number(sessionStorage.getItem('vt-scroll'))
            sessionStorage.removeItem('vt-scroll')
            if (Number.isFinite(y)) window.scrollTo({ top: y, left: 0, behavior: 'instant' })
            return
        }
        if (sessionStorage.getItem('vt-scroll-top')) {
            sessionStorage.removeItem('vt-scroll-top')
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        }
    }, [pathname])

    return null
}
