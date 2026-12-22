'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check, Plus, Star } from 'lucide-react'
import { Button } from '@/ui/button'
import HeroBackdrop from '@/components/media/heroBackdrop'
import { TrailerButton } from '@/components/media/trailerButton'
import SaveToList from '@/components/watched/saveToList'
import { WatchedProvider, useWatched } from '@/components/watched/watchedContext'
import { useMediaState } from '@/components/watched/mediaStateContext'
import Episodes from '@/components/title/episodes'
import TitleExtras, { Cast } from '@/components/title/titleExtras'
import SectionHeading from '@/components/media/sectionHeading'
import { addMedia, addWatched, getWatchedById, removeMedia, removeWatched, setRating } from '@/utils/queries'
import { nextEpisode } from '@/utils/continueWatching'
import { countryName, daysUntil, displayTitle, fmtDate, formatRuntime, languageName, logoWidth, pickLogo, plural, tmdbImg, when, whenIn } from '@/utils/format'

type Props = { item: MovieDetailsProps | ShowDetailsProps; region: string; services: number[]; original?: boolean }
type Fact = { text: React.ReactNode; wide?: boolean }

const PHONE_FADE = 'linear-gradient(0deg, var(--background) 0%, oklch(0.09 0 0 / 0.5) 40%, transparent 70%), ' + 'linear-gradient(180deg, oklch(0 0 0 / 0.5), transparent 30%)'
const DESKTOP_FADE =
    'linear-gradient(90deg, oklch(0.09 0 0 / 0.85) 0%, oklch(0.09 0 0 / 0.45) 40%, transparent 70%), ' +
    'linear-gradient(0deg, var(--background) 0%, oklch(0.09 0 0 / 0.6) 25%, transparent 55%), linear-gradient(180deg, oklch(0 0 0 / 0.5), transparent 24%)'

function certification(item: Props['item'], region: string) {
    if ('release_dates' in item && item.release_dates) {
        const pick = (c: string) => item.release_dates?.results.find((r) => r.iso_3166_1 === c)?.release_dates.find((d) => d.certification)?.certification
        return pick(region) ?? pick('US')
    }
    if ('content_ratings' in item && item.content_ratings) {
        const pick = (c: string) => item.content_ratings?.results.find((r) => r.iso_3166_1 === c)?.rating
        return pick(region) ?? pick('US')
    }
}

const median = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[xs.length >> 1] : null)

function Facts({ facts, rating }: { facts: Fact[]; rating: number }) {
    const line = (items: Fact[], cls: string) => (
        <div className={`flex-wrap items-center gap-x-2.5 gap-y-1 text-sm sm:text-[15px] text-subtle-foreground ${cls}`}>
            {items.map((f, i) => (
                <span key={i} className='contents'>
                    {i > 0 && <span className='text-white/30'>·</span>}
                    <span>{f.text}</span>
                </span>
            ))}
            {rating > 0 && (
                <>
                    <span className='text-white/30'>·</span>
                    <span className='inline-flex items-center gap-1 font-semibold text-foreground'>
                        <Star className='size-[13px] fill-star stroke-none' />
                        {rating.toFixed(1)}
                    </span>
                </>
            )}
        </div>
    )
    return (
        <>
            {line(
                facts.filter((f) => !f.wide),
                'flex sm:hidden',
            )}
            {line(facts, 'hidden sm:flex')}
        </>
    )
}

function Overview({ text }: { text: string }) {
    const [open, setOpen] = useState(false)
    const long = text.length > 300
    return (
        <>
            <p className={`mt-4.5 max-w-[58ch] text-[15px] sm:text-base leading-relaxed text-subtle-foreground ${long && !open ? 'line-clamp-3' : ''}`}>
                {text || 'No overview on TMDB yet.'}
            </p>
            {long && (
                <button type='button' onClick={() => setOpen((o) => !o)} className='mt-1 text-[13px] font-semibold tracking-[0.02em] uppercase cursor-pointer'>
                    {open ? 'Less' : 'More'}
                </button>
            )}
        </>
    )
}

function useRow(id: number) {
    const [row, setRow] = useState<WatchedProps | null | undefined>(undefined)
    useEffect(() => {
        getWatchedById(id).then(({ data }) => setRow(data ?? null))
    }, [id])
    return [row, setRow] as const
}

function RateCell({ item, title, media, initial }: { item: Props['item']; title: string; media: MediaType; initial: number | null }) {
    const [rating, setValue] = useState(initial ?? 0)
    useEffect(() => setValue(initial ?? 0), [initial])
    async function rate(n: number) {
        const next = n === rating ? 0 : n
        const prev = rating
        setValue(next)
        const { error } = await setRating(item.id, media, title, next || null)
        if (error) {
            console.error(error)
            setValue(prev)
        }
    }
    return (
        <Cell label={rating ? `Your rating · ${rating} of 5` : 'Your rating'}>
            <div role='group' aria-label='Your rating' className='flex gap-0.5 -ml-1'>
                {[1, 2, 3, 4, 5].map((i) => (
                    <button
                        key={i}
                        type='button'
                        aria-label={plural(i, 'star')}
                        aria-pressed={i === rating}
                        onClick={() => rate(i)}
                        className={`group p-1 cursor-pointer ${i <= rating ? 'text-star' : 'text-white/22'}`}
                    >
                        <Star className='size-6 fill-current stroke-none transition-transform duration-200 group-hover:scale-115' />
                    </button>
                ))}
            </div>
            {item.vote_average > 0 && (
                <small className='block mt-0.5 text-[13px] text-muted-foreground'>
                    TMDB {item.vote_average.toFixed(1)}
                    {item.vote_count ? ` from ${plural(item.vote_count, 'vote')}` : ''}
                </small>
            )}
        </Cell>
    )
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className='min-w-0 py-4.5 pb-5 sm:py-5.5 sm:pb-6 sm:px-7 sm:first:pl-0 border-border max-sm:border-t max-sm:first:border-t-0 sm:border-l sm:first:border-l-0'>
            <div className='label mb-3'>{label}</div>
            {children}
        </div>
    )
}

function WhereToWatch({ item, region, services }: Props) {
    const p = item['watch/providers']?.results?.[region]
    const flat = p?.flatrate ?? []
    const stores = new Set([...(p?.rent ?? []), ...(p?.buy ?? [])].map((x) => x.provider_id)).size
    const note = flat.length
        ? stores
            ? `Or rent and buy in ${plural(stores, 'store')}`
            : `Streaming in ${countryName(region)}`
        : stores
          ? `Rent or buy in ${plural(stores, 'store')}`
          : `Not streaming in ${countryName(region)} yet`
    return (
        <Cell label='Where to watch'>
            <div className='flex flex-wrap items-center gap-2'>
                {flat.map((x) => (
                    <img
                        key={x.provider_id}
                        src={tmdbImg(x.logo_path, 'w92')}
                        alt={x.provider_name}
                        title={`${x.provider_name}${services.includes(x.provider_id) ? ', one of your services' : ''}`}
                        className='size-[34px] rounded-lg ring-1 ring-border'
                    />
                ))}
                {flat.length === 1 && <b className='ml-1 text-[15px] font-medium'>{flat[0].provider_name}</b>}
                <small className='w-full text-[13px] text-muted-foreground'>
                    {note}
                    {flat.length || stores ? ' · via JustWatch' : ''}
                </small>
            </div>
        </Cell>
    )
}

function Info({ item, region, epRuntime }: { item: Props['item']; region: string; epRuntime: number | null }) {
    const show = 'first_air_date' in item ? item : null
    const movie = show ? null : (item as MovieDetailsProps)
    const crew = item.credits?.crew ?? []
    const who = (jobs: string[]) => [...new Set(crew.filter((c) => jobs.includes(c.job)).map((c) => c.name))].join(', ')
    const kind = show ? 'shows' : 'movies'
    const date = show?.first_air_date ?? movie?.release_date ?? ''
    const epLength = epRuntime ?? show?.episode_run_time?.[0]
    const rows: [string, React.ReactNode][] = [
        [show ? 'First aired' : date && daysUntil(date) > 0 ? 'Release' : 'Released', date && fmtDate(date)],
        ['Status', show && (show.status === 'Returning Series' ? 'Returning' : show.status)],
        ['Episodes', show && show.number_of_episodes > 0 && `${plural(show.number_of_episodes, 'episode')}, ${plural(show.number_of_seasons, 'season')}`],
        ['Runtime', show ? epLength && `About ${formatRuntime(epLength)} an episode` : movie?.runtime && formatRuntime(movie.runtime)],
        ['Rated', certification(item, region) ?? ''],
        [show ? 'Created by' : 'Directed by', show ? show.created_by.map((c) => c.name).join(', ') : who(['Director'])],
        ['Written by', who(['Screenplay', 'Writer'])],
        ['Music', who(['Original Music Composer'])],
        ['Cinematography', who(['Director of Photography'])],
        [show ? 'Network' : 'Studio', (show ? show.networks : item.production_companies).map((s) => s.name).join(', ')],
        [
            'Genres',
            item.genres.length > 0 &&
                item.genres.map((g, i) => (
                    <span key={g.id}>
                        {i > 0 && ', '}
                        <Link href={`/discover/${kind}?genre=${g.id}&name=${encodeURIComponent(g.name)}`} className='hover:text-foreground hover:underline'>
                            {g.name}
                        </Link>
                    </span>
                )),
        ],
        ['Original language', languageName(item.original_language, 'en')],
        ['Original title', (show ? show.original_name !== show.name && show.original_name : movie!.original_title !== movie!.title && movie!.original_title) || ''],
    ]
    const shown = rows.filter(([, v]) => v)
    return (
        <section className='flex flex-col gap-3.5 sm:gap-4.5'>
            <SectionHeading>Information</SectionHeading>
            <dl className='grid grid-cols-2 min-[860px]:grid-cols-3 min-[1100px]:grid-cols-4 gap-x-5 gap-y-5.5 sm:gap-x-8 sm:gap-y-7 max-w-[1080px]'>
                {shown.map(([k, v]) => (
                    <div key={k} className='min-w-0'>
                        <dt className='label mb-1.5'>{k}</dt>
                        <dd className='text-sm leading-[1.55] text-subtle-foreground wrap-break-word'>{v}</dd>
                    </div>
                ))}
            </dl>
        </section>
    )
}

function Page({ item, region, services, original }: Props) {
    const ms = useMediaState()
    const ctx = useWatched()
    const show = 'first_air_date' in item ? item : null
    const movie = show ? null : (item as MovieDetailsProps)
    const media: MediaType = show ? 'show' : 'movie'
    const title = displayTitle(item, original)
    const [row, setRow] = useRow(item.id)
    const [epRuntime, setEpRuntime] = useState<number | null>(null)
    const listed = ms?.isListed(item.id) ?? false

    const logo = pickLogo(item, original)
    const date = show?.first_air_date ?? movie?.release_date ?? ''
    const future = !!date && daysUntil(date) > 0
    const endYear = show && ['Ended', 'Canceled'].includes(show.status) ? show.last_air_date?.slice(0, 4) : ''
    const years = date ? (endYear && endYear !== date.slice(0, 4) ? `${date.slice(0, 4)}–${endYear}` : date.slice(0, 4)) : ''
    const cert = certification(item, region)
    const facts: Fact[] = [
        { text: show ? 'TV series' : 'Movie', wide: true },
        { text: years },
        {
            text: item.genres
                .slice(0, 2)
                .map((g) => g.name)
                .join(', '),
            wide: true,
        },
        { text: cert && <span className='px-[5px] rounded border border-white/35 text-xs font-semibold leading-[18px]'>{cert}</span> },
        { text: show ? (show.number_of_seasons ? plural(show.number_of_seasons, 'season') : '') : movie?.runtime ? formatRuntime(movie.runtime) : '' },
    ].filter((f) => f.text)

    const watchedRow = show ? (ctx?.watched ?? null) : (row ?? null)
    const firstAired = show?.seasons.find((x) => x.season_number > 0 && ctx?.airedEpisodeCount(x.season_number))
    const upNext = !show ? null : watchedRow ? nextEpisode({ show, watched: watchedRow }) : firstAired ? { season: firstAired.season_number, episode: 1 } : null
    const nextAir = show?.next_episode_to_air
    const airsSoon = nextAir?.air_date && daysUntil(nextAir.air_date) >= 0 ? nextAir : null
    const lead = show ? show.created_by.map((c) => c.name) : (item.credits?.crew ?? []).filter((c) => c.job === 'Director').map((c) => c.name)
    const starring = (item.credits?.cast ?? []).slice(0, 3)

    async function toggleList() {
        if (!ms?.listId) return
        const { data, error } = listed ? await removeMedia(item.id, ms.listId) : await addMedia(item.id, media, ms.listId)
        if (error) {
            console.error(error)
            return
        }
        if (data) ms.setListed(item.id, !listed)
    }

    async function toggleMovieSeen() {
        if (row) {
            const { error } = await removeWatched(item.id)
            if (error) {
                console.error(error)
                return
            }
            setRow(null)
            ms?.setWatched(item.id, false)
            return
        }
        const { data, error } = await addWatched(item.id, 'movie', title)
        if (error || !data) {
            console.error(error)
            return
        }
        setRow(data)
        ms?.setWatched(item.id, true)
        if (listed && ms?.listId && !(await removeMedia(item.id, ms.listId)).error) ms.setListed(item.id, false)
    }

    let main: React.ReactNode
    if (show) {
        main = upNext ? (
            <Button onClick={() => ctx?.setEpisode(upNext.season, upNext.episode, true)} className='max-sm:basis-full max-sm:grow'>
                <Check className='size-[18px]' />
                Mark S{upNext.season} E{upNext.episode} watched
            </Button>
        ) : (
            <Button variant='glass' disabled className='max-sm:basis-full max-sm:grow'>
                <Check className='size-[18px]' />
                {watchedRow ? (airsSoon ? `Caught up · next ${whenIn(airsSoon.air_date)}` : 'All caught up') : airsSoon ? `Starts ${whenIn(airsSoon.air_date)}` : 'No episodes yet'}
            </Button>
        )
    } else {
        main = (
            <Button
                variant={row ? 'glass' : 'default'}
                aria-pressed={!!row}
                disabled={future || row === undefined}
                onClick={toggleMovieSeen}
                className='max-sm:basis-full max-sm:grow'
            >
                <Check className='size-[18px]' />
                {future ? `Out ${fmtDate(date)}` : row ? 'Watched' : 'Mark as watched'}
            </Button>
        )
    }

    let first: React.ReactNode = null
    if (show && ctx) {
        const ss = show.seasons.filter((s) => s.season_number > 0 && ctx.airedEpisodeCount(s.season_number) > 0)
        const A = ss.reduce((n, s) => n + ctx.airedEpisodeCount(s.season_number), 0)
        const W = ss.reduce((n, s) => n + ctx.watchedCount(s.season_number), 0)
        const bar = (w: number, a: number) => (
            <div className='h-1 rounded-xs bg-white/12 overflow-hidden'>
                <i className='block h-full bg-brand transition-[width] duration-500' style={{ width: `${a ? (w / a) * 100 : 0}%` }} />
            </div>
        )
        if (ss.length)
            first = (
                <Cell label='Your progress'>
                    <div className='mb-2.5 text-[15px]'>
                        {W ? `${W} of ${plural(A, 'episode')}` : 'Not started'}
                        {W > 0 && A > W && <small className='text-[13px] text-muted-foreground'> · {A - W} to go</small>}
                    </div>
                    {ss.length <= 12 ? (
                        <div className='flex gap-1'>
                            {ss.map((s) => {
                                const a = ctx.airedEpisodeCount(s.season_number),
                                    w = ctx.watchedCount(s.season_number)
                                return (
                                    <div key={s.season_number} title={`Season ${s.season_number}: ${w} of ${a}`} className='flex-1 min-w-0 max-w-14'>
                                        {bar(w, a)}
                                        <small className='block mt-1.5 text-[11px] text-muted-foreground whitespace-nowrap'>S{s.season_number}</small>
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        bar(W, A)
                    )}
                </Cell>
            )
    } else if (movie && date) {
        first = (
            <Cell label={future ? 'Release' : 'Released'}>
                <div className='text-[15px]'>
                    {fmtDate(date)}
                    <small className='block mt-0.5 text-[13px] text-muted-foreground'>
                        {future ? `${when(date)}${daysUntil(date) > 6 ? `, in ${plural(daysUntil(date), 'day')}` : ''}` : row ? 'You’ve seen it' : 'Not seen yet'}
                    </small>
                </div>
            </Cell>
        )
    }

    return (
        <div className='relative w-full'>
            <div data-full-bleed className='relative flex items-end sm:min-h-[min(760px,80vh)]'>
                <HeroBackground id={item.id} backdrop={item.backdrop_path} poster={item.poster_path} />

                <div
                    className={
                        'relative flex flex-col sm:flex-row items-start sm:items-end gap-5 sm:gap-9 w-full px-gx pb-6 sm:pb-10 ' +
                        'pt-[calc(var(--spacing-hh)+190px)] sm:pt-[calc(var(--spacing-hh)+48px)]'
                    }
                >
                    {!item.backdrop_path && item.poster_path && (
                        <div
                            className={
                                'vt-poster-hero shrink-0 w-[132px] sm:w-[220px] aspect-2/3 rounded-xl overflow-hidden bg-surface-2 ' +
                                'shadow-[0_30px_70px_-10px_#000,0_0_0_1px_oklch(1_0_0/0.14)]'
                            }
                            style={{ viewTransitionName: 'active-poster' }}
                        >
                            <img src={tmdbImg(item.poster_path, 'w500')} alt={`${title} poster`} className='size-full object-cover' />
                        </div>
                    )}
                    <div className='max-w-[640px] min-w-0'>
                        <h1 className='mb-3.5 sm:mb-5 display text-4xl sm:text-6xl leading-[0.98] tracking-[-0.035em] wrap-anywhere'>
                            {logo ? (
                                <>
                                    <img
                                        src={tmdbImg(logo.file_path, 'w500')}
                                        alt=''
                                        className='max-w-[78%] sm:max-w-full h-auto drop-shadow-[0_4px_24px_oklch(0_0_0/0.5)]'
                                        style={{ width: logoWidth(logo.aspect_ratio || 3, 480, 170) }}
                                    />
                                    <span className='sr-only'>{title}</span>
                                </>
                            ) : (
                                title
                            )}
                        </h1>
                        <Facts facts={facts} rating={item.vote_average} />
                        {airsSoon && (
                            <p className='inline-flex items-center gap-2 mt-3.5 text-sm font-medium'>
                                <span className='size-[7px] rounded-full bg-brand shadow-[0_0_0_4px_oklch(0.74_0.17_152/0.18)]' />
                                {airsSoon.episode_number === 1 ? `Season ${airsSoon.season_number} starts` : `S${airsSoon.season_number} E${airsSoon.episode_number} airs`}{' '}
                                {whenIn(airsSoon.air_date)}
                            </p>
                        )}
                        <Overview text={item.overview} />
                        {lead.length > 0 && (
                            <div className='mt-2.5 text-sm text-muted-foreground'>
                                {show ? 'Created by' : 'Directed by'} <span className='text-subtle-foreground'>{lead.join(', ')}</span>
                            </div>
                        )}
                        <div className='flex flex-wrap items-center gap-2.5 mt-5.5 sm:mt-7'>
                            {main}
                            <TrailerButton videos={item.videos?.results ?? []} />
                            <Button
                                variant={listed ? 'default' : 'glass'}
                                size='round'
                                aria-pressed={listed}
                                onClick={toggleList}
                                aria-label={listed ? 'Remove from watchlist' : 'Add to watchlist'}
                                data-tip={listed ? 'On your watchlist' : 'Add to watchlist'}
                            >
                                {listed ? <Check className='size-[18px]' /> : <Plus className='size-[18px]' />}
                            </Button>
                            <SaveToList tmdbId={item.id} mediaType={media} />
                        </div>
                    </div>
                </div>
                {starring.length > 0 && (
                    <div className='hidden min-[860px]:block absolute right-gx bottom-11 max-w-[360px] text-sm leading-normal text-right text-muted-foreground'>
                        Starring <span className='text-subtle-foreground'>{starring.map((c) => c.name).join(', ')}</span>
                    </div>
                )}
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] mx-gx sm:mt-2 border-y border-border'>
                {first}
                <RateCell item={item} title={title} media={media} initial={watchedRow?.rating ?? null} />
                <WhereToWatch item={item} region={region} services={services} />
            </div>

            <div className='flex flex-col gap-sec mt-sec px-gx'>
                {show && <Episodes show={show} upNext={upNext} onEpisodes={(eps) => setEpRuntime(median(eps.flatMap((e) => e.runtime ?? [])))} />}
                <Cast cast={item.credits?.cast ?? []} />
                <TitleExtras id={item.id} media={media} collectionId={movie?.belongs_to_collection?.id} />
                <Info item={item} region={region} epRuntime={epRuntime} />
            </div>
        </div>
    )
}

export default function TitlePage(props: Props) {
    return 'first_air_date' in props.item ? (
        <WatchedProvider show={props.item}>
            <Page {...props} />
        </WatchedProvider>
    ) : (
        <Page {...props} />
    )
}

export function HeroBackground({ id, backdrop, poster }: { id: number; backdrop: string | null; poster: string | null }) {
    return (
        <div className='absolute inset-x-0 top-0 h-[420px] sm:inset-0 sm:h-auto overflow-hidden pointer-events-none'>
            <HeroBackdrop id={id}>
                {backdrop ? (
                    <img
                        src={tmdbImg(backdrop, 'w1280')}
                        srcSet={['w780 780w', 'w1280 1280w', 'original 1920w'].map((s) => `${tmdbImg(backdrop, s.split(' ')[0])} ${s.split(' ')[1]}`).join(', ')}
                        sizes='100vw'
                        alt=''
                        fetchPriority='high'
                        className='size-full object-cover object-[center_20%]'
                    />
                ) : (
                    poster && <img src={tmdbImg(poster, 'w342')} alt='' className='size-full object-cover blur-[40px] saturate-150 brightness-70 scale-130' />
                )}
                <div className='absolute inset-0 sm:hidden' style={{ background: PHONE_FADE }} />
                <div className='absolute inset-0 max-sm:hidden' style={{ background: DESKTOP_FADE }} />
            </HeroBackdrop>
        </div>
    )
}
