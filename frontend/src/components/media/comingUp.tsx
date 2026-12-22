import Link from 'next/link'
import SectionHeading from '@/components/media/sectionHeading'
import { Rail } from '@/ui/rail'
import { daysUntil, fmtDate, realEpisodeName, tmdbImg } from '@/utils/format'
import { getFollowed } from '@/utils/queries'
import { getMovieCollection } from '@/utils/tmdbApi'

export type Soon = {
    id: number
    type: MediaType
    title: string
    poster: string | null
    backdrop: string | null
    date: string
    days: number
    what: string
    providers: WatchProviders
}

export async function followedSoon(): Promise<Soon[]> {
    const { data } = await getFollowed()
    const collections = await Promise.all((data ?? []).map((f) => getMovieCollection(f.id)))
    return collections.flatMap(({ data: c }) =>
        (c?.parts ?? [])
            .filter((p) => p.release_date && daysUntil(p.release_date) > 0)
            .map((p): Soon => ({
                id: p.id,
                type: 'movie',
                title: p.title ?? '',
                poster: p.poster_path,
                backdrop: p.backdrop_path,
                providers: null,
                date: p.release_date,
                days: daysUntil(p.release_date),
                what: `New in ${c!.name}`,
            })),
    )
}

export function comingUp(details: (ShowDetailsProps | MovieDetailsProps)[], withinDays = 30, max = 8, followed: Soon[] = []): Soon[] {
    const out = new Map<number, Soon>(followed.map((s) => [s.id, s]))
    for (const d of details) {
        const base = { id: d.id, poster: d.poster_path, backdrop: d.backdrop_path, providers: d['watch/providers'] }
        if ('name' in d) {
            const n = d.next_episode_to_air
            if (!n?.air_date) continue
            const name = realEpisodeName(n.name)
            out.set(d.id, {
                ...base,
                type: 'show',
                title: d.name,
                date: n.air_date,
                days: daysUntil(n.air_date),
                what: `S${n.season_number} E${n.episode_number}${name ? ` · ${name}` : ''}`,
            })
        } else if (d.release_date) {
            out.set(d.id, { ...base, type: 'movie', title: d.title, date: d.release_date, days: daysUntil(d.release_date), what: 'Release' })
        }
    }
    return [...out.values()]
        .filter((s) => s.days >= 0 && s.days <= withinDays)
        .sort((a, b) => a.days - b.days)
        .slice(0, max)
}

const soonWhen = (s: Soon) =>
    s.days === 0 ? 'Today' : s.days === 1 ? 'Tomorrow' : fmtDate(s.date, s.days < 7 ? { weekday: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' })

export default function ComingUp({ items }: { items: Soon[] }) {
    if (!items.length) return null
    return (
        <section className='flex flex-col gap-3.5 sm:gap-4.5'>
            <SectionHeading href='/upcoming' linkLabel='Calendar'>
                Coming up for you
            </SectionHeading>
            <Rail className='pb-1'>
                {items.map((s) => (
                    <Link
                        key={s.id}
                        href={`/${s.type}?id=${s.id}`}
                        className='flex items-center gap-3.5 w-[270px] sm:w-[304px] p-2.5 pr-4 rounded-[14px] bg-surface-1 hover:bg-surface-2 ring-1 ring-inset ring-border'
                    >
                        {s.poster ? (
                            <img src={tmdbImg(s.poster, 'w185')} alt='' loading='lazy' className='w-12 aspect-2/3 rounded-md object-cover shrink-0' />
                        ) : (
                            <span className='w-12 aspect-2/3 rounded-md bg-surface-3 shrink-0' />
                        )}
                        <span className='min-w-0'>
                            <em className={`block not-italic text-xs font-semibold tracking-[0.02em] ${s.days <= 1 ? 'text-brand' : 'text-subtle-foreground'}`}>{soonWhen(s)}</em>
                            <b className='block mt-0.5 text-sm font-semibold truncate'>{s.title}</b>
                            <small className='block text-[13px] text-muted-foreground truncate'>{s.what}</small>
                        </span>
                    </Link>
                ))}
            </Rail>
        </section>
    )
}
