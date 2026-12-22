'use client'

import Link from 'next/link'
import { getNotifications } from '@/utils/queries'
import { getDetails } from '@/utils/library'
import { tmdbImg, when } from '@/utils/format'

export type FeedEntry = NotificationEntry & { poster: string | null }

const KEY = 'notif-read-at'
export const readAt = () => {
    try {
        return localStorage.getItem(KEY) ?? ''
    } catch {
        return ''
    }
}
export const markRead = () => {
    try {
        localStorage.setItem(KEY, new Date().toISOString())
    } catch {
        /* private mode */
    }
}

const iso = (d: string) => (d.includes('T') ? d : `${d.replace(' ', 'T')}Z`)
export const isNew = (e: NotificationEntry, since: string) => iso(e.sent_at) > since

const posters = new Map<string, Promise<string | null>>()
function posterOf(url: string | null) {
    const m = url?.match(/^\/(movie|show)\?id=(\d+)/)
    if (!m) return Promise.resolve(null)
    if (!posters.has(url!)) {
        const id = Number(m[2])
        posters.set(
            url!,
            getDetails(m[1] as MediaType, id).then((r) => r.data?.poster_path ?? null),
        )
    }
    return posters.get(url!)!
}

export async function loadFeed(limit = 30): Promise<FeedEntry[]> {
    const { data } = await getNotifications()
    const entries = (data ?? []).slice(0, limit)
    return Promise.all(entries.map(async (e) => ({ ...e, poster: await posterOf(e.notif_url) })))
}

export function FeedItem({ e, fresh, small, onClick }: { e: FeedEntry; fresh?: boolean; small?: boolean; onClick?: () => void }) {
    const body = (
        <>
            {e.poster ? (
                <img src={tmdbImg(e.poster, 'w92')} alt='' className={`${small ? 'w-9' : 'w-[46px]'} aspect-2/3 shrink-0 rounded-md object-cover bg-surface-2`} />
            ) : (
                <span className={`${small ? 'w-9' : 'w-[46px]'} aspect-2/3 shrink-0 rounded-md bg-surface-2`} />
            )}
            <span className='min-w-0'>
                <b className={`flex items-center gap-2 font-semibold ${small ? 'text-sm' : 'text-[15px]'}`}>
                    <span className='truncate'>{e.notif_title}</span>
                    {fresh && <span className='size-[7px] shrink-0 rounded-full bg-brand' aria-label='New' />}
                </b>
                <small className={`block text-subtle-foreground ${small ? 'text-[13px]' : 'text-sm'}`}>{e.notif_body}</small>
            </span>
            <time dateTime={iso(e.sent_at)} className='ml-auto pl-3 text-[13px] text-muted-foreground whitespace-nowrap'>
                {when(iso(e.sent_at).slice(0, 10))}
            </time>
        </>
    )
    const cls = 'flex items-center gap-3.5 py-3 border-t border-border first:border-t-0'
    return e.notif_url?.startsWith('/') ? (
        <Link href={e.notif_url} onClick={onClick} className={`${cls} hover:bg-white/4`}>
            {body}
        </Link>
    ) : (
        <div className={cls}>{body}</div>
    )
}
