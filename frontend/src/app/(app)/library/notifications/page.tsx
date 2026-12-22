'use client'

import { useState } from 'react'
import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import Link from 'next/link'
import { getFollowed, getNotifyOff, setFollow, setNotify } from '@/utils/queries'
import { buttonClasses } from '@/ui/button'
import { PushNotificationManager } from './client'
import { Group, PageHead, ROW, RowText, SwitchRow, type Saving } from '@/components/library/library'
import { FeedItem, loadFeed, type FeedEntry } from '@/components/nav/notificationFeed'

type Kind = 'episodes' | 'movies' | 'collections'
const KINDS: [Kind, string, string][] = [
    ['episodes', 'New episodes', 'Of shows you watch or have on a list'],
    ['movies', 'Movie releases', 'For movies on your lists'],
    ['collections', 'Collections', 'New movies in collections you follow or have watched from'],
]

function TellMeAbout({ initialOff }: { initialOff: Kind[] }) {
    const [off, setOff] = useState(initialOff)
    const [state, setState] = useState<Partial<Record<Kind, Saving>>>({})
    async function toggle(kind: Kind, on: boolean) {
        setOff((o) => (on ? o.filter((k) => k !== kind) : [...o, kind]))
        const { error } = await setNotify(kind, on)
        if (error) setOff((o) => (on ? [...o, kind] : o.filter((k) => k !== kind)))
        setState((s) => ({ ...s, [kind]: error ? 'error' : 'saved' }))
        setTimeout(() => setState((s) => ({ ...s, [kind]: undefined })), 2000)
    }
    return (
        <Group title='Tell me about'>
            {KINDS.map(([kind, label, hint]) => (
                <SwitchRow key={kind} label={label} hint={hint} checked={!off.includes(kind)} onChange={(on) => toggle(kind, on)} state={state[kind]} />
            ))}
        </Group>
    )
}

function Following({ initial }: { initial: { id: number; name: string }[] }) {
    const [follows, setFollows] = useState(initial)
    async function unfollow(f: { id: number; name: string }) {
        setFollows((xs) => xs.filter((x) => x.id !== f.id))
        const { error } = await setFollow(f.id, f.name, false)
        if (error) setFollows((xs) => [f, ...xs])
    }
    return (
        <Group title='Collections you follow'>
            {follows.length ? (
                follows.map((f) => (
                    <div key={f.id} className={ROW}>
                        <Link href={`/collection?id=${f.id}`} className='flex-1 min-w-0 text-[15px] truncate hover:underline'>
                            {f.name}
                        </Link>
                        <button type='button' onClick={() => unfollow(f)} className={buttonClasses('glass', 'sm')}>
                            Unfollow
                        </button>
                    </div>
                ))
            ) : (
                <div className={ROW}>
                    <RowText label='None yet' hint='Follow one from any movie that belongs to a collection.' />
                </div>
            )}
        </Group>
    )
}

async function renderPage() {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
    const [feed, { data: off }, { data: follows }] = await Promise.all([loadFeed(), getNotifyOff(), getFollowed()])

    return (
        <div className='max-w-[760px]'>
            <PageHead title='Notifications' />
            <div className='flex flex-col gap-8'>
                <Group title='Push notifications'>
                    <PushNotificationManager />
                    <div className='hide-in-app px-4 py-3.5'>
                        <span className='block text-[15px]'>Install the app</span>
                        <small className='block text-[13px] text-muted-foreground'>
                            {isIOS ? 'Tap Share, then Add to Home Screen.' : 'Open your browser menu and choose Add to Home Screen.'} iPhones only send pushes to installed apps.
                        </small>
                    </div>
                </Group>
                <TellMeAbout initialOff={off ?? []} />
                <Following initial={follows ?? []} />
                <section className='flex flex-col gap-1'>
                    <h2 className='display text-lg leading-[1.2] mb-1.5'>Recent</h2>
                    {feed.length === 0 ? <p className='text-sm text-muted-foreground'>Nothing sent yet.</p> : feed.map((e: FeedEntry) => <FeedItem key={e.id} e={e} />)}
                </section>
            </div>
        </div>
    )
}

export default function Page() {
    return useLoad('notifications', renderPage) ?? <Loading />
}
