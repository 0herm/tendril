'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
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

    useEffect(() => {
        const main = document.querySelector('main')
        if (!main || matchMedia('(prefers-reduced-motion: reduce)').matches) return
        const fade = (img: HTMLImageElement) => {
            if (img.complete) return
            img.style.opacity = '0'
            img.addEventListener(
                'error',
                () => {
                    img.style.opacity = ''
                },
                { once: true },
            )
            img.addEventListener(
                'load',
                () => {
                    img.style.opacity = ''
                    const to = Number(getComputedStyle(img).opacity)
                    if (to) img.animate({ opacity: [0, to] }, { duration: 450, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
                },
                { once: true },
            )
        }
        main.querySelectorAll('img').forEach(fade)
        const mo = new MutationObserver((records) => {
            for (const r of records)
                for (const n of r.addedNodes) {
                    if (n instanceof HTMLImageElement) fade(n)
                    else if (n instanceof HTMLElement) n.querySelectorAll('img').forEach(fade)
                }
        })
        mo.observe(main, { childList: true, subtree: true })
        return () => mo.disconnect()
    }, [])

    const traversed = useRef(false)
    const first = useRef(true)
    useEffect(() => {
        const onPop = () => {
            traversed.current = true
        }
        window.addEventListener('popstate', onPop)
        return () => window.removeEventListener('popstate', onPop)
    }, [])
    useEffect(() => {
        if (first.current || traversed.current) {
            first.current = traversed.current = false
            return
        }
        const main = document.querySelector('main')!
        const focusH1 = (onlyIfLost: boolean) => {
            const a = document.activeElement
            if (onlyIfLost ? a && a !== document.body : a?.matches('input, textarea, select, [popover] *')) return
            const h = main.querySelector('h1')
            if (!h) return
            h.tabIndex = -1
            h.focus({ preventScroll: true })
        }
        focusH1(false)
        const mo = new MutationObserver(() => focusH1(true))
        mo.observe(main, { childList: true, subtree: true })
        const t = setTimeout(() => mo.disconnect(), 4000)
        return () => {
            mo.disconnect()
            clearTimeout(t)
        }
    }, [pathname])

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
