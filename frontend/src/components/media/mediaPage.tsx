import config from '@config'
import { formatDate, formatMoney, formatRuntime, formatVotes, languageName, names } from '@/utils/format'
import Image from 'next/image'
import { ArrowUpRight, Image as ImageIcon, Star } from 'lucide-react'
import ListTool from '@/components/watched/dialog'
import WatchedTool from '@/components/watched/watchedDialog'
import RatingTool from '@/components/rating/ratingTool'
import { TrailerButton } from '@/components/media/trailerButton'
import ExpandableText from '@/components/media/expandableText'
import { HERO_ROW, HERO_TITLE, HERO_TITLE_SIZE } from '@/components/media/mediaPageSkeleton'
import HeroBackdrop from '@/components/media/heroBackdrop'
import SeasonSection from '@/components/media/seasonSection'
import SectionHeading from '@/components/media/sectionHeading'
import { WatchedProvider } from '@/components/watched/watchedContext'
import BackButton from '@/components/nav/backButton'

type MediaPageProps = {
    item: MovieDetailsProps | ShowDetailsProps
    media: 'movie' | 'show'
    region?: string | null
    language?: string | null
    extras?: React.ReactNode
}

export default function MediaPage({ item, media, region, language, extras }: MediaPageProps) {
    const movie = media === 'movie' ? item as MovieDetailsProps : null
    const show  = media === 'show'  ? item as ShowDetailsProps  : null

    const activeRegion   = region   || 'GB'
    const activeLanguage = language || 'en-GB'
    const regionProviders = (item['watch/providers']?.results[activeRegion] ?? {}) as Record<string, unknown>
    const sortedProviders = Object.fromEntries(
        ['flatrate', 'rent', 'buy'].filter((k) => k in regionProviders).map((k) => [k, regionProviders[k]])
    )

    const year = (movie?.release_date ?? show?.first_air_date ?? '').slice(0, 4)
    const title = movie?.title ?? show?.name ?? ''
    const originalTitle = movie?.original_title ?? show?.original_name
    const runtime = movie?.runtime ?? null
    const voteCount = item.vote_count ?? 0
    const seasons = show?.seasons.filter((s) => s.season_number > 0) ?? []

    const content = (
        <div
            className='relative w-full flex flex-col'
            data-ambient={item.id}
        >
            <div
                aria-hidden
                className='fixed inset-0 -z-10 pointer-events-none'
                style={{ background: 'radial-gradient(90% 70% at 50% 0%, color-mix(in oklab, var(--ambient) 8%, transparent), transparent 75%)' }}
            />

            <div data-full-bleed className='relative w-full flex flex-col justify-end overflow-hidden min-h-[60vh] sm:min-h-[min(72vh,43.75rem)]'>
                <BackButton
                    className='absolute z-20 left-5 sm:left-6 max-sm:hidden'
                    style={{ top: 'calc(3.5rem + env(safe-area-inset-top, 0px) + 0.75rem)' }}
                />
                <HeroBackdrop id={item.id}>
                    {item.backdrop_path && (
                        <Image
                            src={`https://image.tmdb.org/t/p/w780${item.backdrop_path}`}
                            alt=''
                            fill
                            priority
                            className='object-cover opacity-40 sm:opacity-60 sm:blur-sm'
                            style={{ objectPosition: 'center 25%' }}
                        />
                    )}
                    <div className='absolute inset-0 bg-linear-to-t from-background from-[2%] via-background/45 via-[45%] to-background/15' />
                    <div className='absolute inset-0 bg-linear-to-r from-background/55 via-background/15 to-transparent hidden sm:block' />
                    <div
                        aria-hidden
                        className='absolute inset-x-0 bottom-0 h-1/2 pointer-events-none mix-blend-screen'
                        style={{
                            background: 'radial-gradient(70% 90% at 18% 100%, color-mix(in oklab, var(--ambient) 20%, transparent), transparent 70%)',
                        }}
                    />
                </HeroBackdrop>

                <div className='relative z-10 w-full px-5 sm:px-6'>
                    <div
                        className={HERO_ROW}
                    >
                        {item.poster_path && (
                            <div
                                className={
                                    'vt-poster-hero relative aspect-[2/3] w-44 sm:w-36 md:w-44 rounded-2xl overflow-hidden ' +
                                    'shadow-float ring-1 ring-white/15 shrink-0'
                                }
                                style={{ viewTransitionName: 'active-poster' } as React.CSSProperties}
                            >
                                <Image
                                    src={`${config.url.POSTER_URL}${item.poster_path}`} alt={title} fill priority
                                    className='object-cover bg-muted flex items-center justify-center text-center text-xs text-muted-foreground'
                                />
                            </div>
                        )}
                        <div className='flex flex-col items-center sm:items-start gap-3.5 flex-1 min-w-0 w-full'>
                            <div className='flex flex-col gap-1.5'>
                                <h1
                                    className={HERO_TITLE}
                                    style={HERO_TITLE_SIZE}
                                >
                                    {title}
                                </h1>
                                {originalTitle !== title && <p className='text-sm text-white/55'>{originalTitle}</p>}
                            </div>
                            <p className='flex flex-wrap items-center justify-center sm:justify-start gap-x-1.5 text-[13px] text-white/65 tabular-nums'>
                                {[
                                    year,
                                    runtime ? formatRuntime(runtime) : null,
                                    show && show.number_of_seasons > 0 ? `${show.number_of_seasons} season${show.number_of_seasons !== 1 ? 's' : ''}` : null,
                                    item.genres.slice(0, 2).map((g) => g.name).join(', ') || null,
                                ].filter(Boolean).join('  ·  ')}
                                {item.vote_average > 0 && (
                                    <span className='inline-flex items-center gap-1 text-white/85'>
                                        <span className='text-white/30'>·</span>
                                        <Star className='h-3 w-3 fill-yellow-400 stroke-none' />
                                        {item.vote_average.toFixed(1)}
                                    </span>
                                )}
                            </p>
                            {item.tagline && <p className='hidden sm:block text-sm italic text-white/55 leading-snug line-clamp-1'>&ldquo;{item.tagline}&rdquo;</p>}
                            <div className='flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2 pt-1'>
                                <ListTool tmdbId={item.id} mediaType={media} />
                                <WatchedTool tmdbID={item.id} mediaType={media} media={item} />
                                <TrailerButton videos={item.videos?.results ?? []} />
                            </div>
                            <RatingTool tmdbID={item.id} mediaType={media} title={title} />
                        </div>
                    </div>
                </div>
            </div>

            <div className='w-full px-5 sm:px-6'>
                <div className='max-w-6xl mx-auto flex flex-col gap-10 pt-10'>
                    {item.overview && (
                        <section className='flex flex-col gap-3'>
                            <SectionHeading>Overview</SectionHeading>
                            <ExpandableText text={item.overview} />
                        </section>
                    )}

                    <section className='flex flex-col gap-4'>
                        <SectionHeading>Where to Watch</SectionHeading>
                        {Object.keys(sortedProviders).length > 0 ? (
                            <div className='flex flex-col gap-5'>
                                {Object.entries(sortedProviders).map(([key, value]) => (
                                    <div key={key} className='flex flex-col gap-3'>
                                        <p className='text-[10px] font-bold text-muted-foreground uppercase tracking-[0.1em]'>
                                            {key === 'flatrate' ? 'Stream' : key === 'buy' ? 'Buy' : 'Rent'}
                                        </p>
                                        <div className='flex flex-wrap gap-x-3 gap-y-4'>
                                            {Array.isArray(value) && value.map((provider, i) => (
                                                <div key={i} className='flex flex-col items-center gap-2 shrink-0 group'>
                                                    <div
                                                        className={
                                                            'relative w-13 h-13 rounded-2xl overflow-hidden bg-surface-2 ring-1 ring-border ' +
                                                            'shadow-md transition-shadow group-hover:ring-ambient/50'
                                                        }
                                                    >
                                                        {provider.logo_path ? (
                                                            <Image
                                                                src={`${config.url.IMAGE_URL}${provider.logo_path}`}
                                                                alt={provider.provider_name} fill
                                                                className='object-cover'
                                                            />
                                                        ) : (
                                                            <div className='flex items-center justify-center h-full w-full bg-muted'>
                                                                <ImageIcon className='h-5 w-5 text-muted-foreground' />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <span className='text-[10px] text-muted-foreground max-w-16 truncate text-center leading-tight'>
                                                        {provider.provider_name}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className='text-sm text-muted-foreground'>Not available for your region.</p>
                        )}
                    </section>

                    {seasons.length > 0 && <SeasonSection showId={item.id} seasons={seasons} />}

                    <section className='flex flex-col gap-4'>
                        <SectionHeading>Information</SectionHeading>
                        <dl className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-5'>
                            <Fact label='Status'><StatusBadge status={item.status} /></Fact>
                            {movie && <Fact label='Released'>{formatDate(movie.release_date, activeLanguage)}</Fact>}
                            {runtime ? <Fact label='Runtime'>{formatRuntime(runtime)}</Fact> : null}
                            {item.vote_count > 0 && <Fact label='TMDB Rating'>{item.vote_average.toFixed(1)} · {formatVotes(voteCount)} votes</Fact>}
                            <Fact label='Original Language'>{languageName(item.original_language, activeLanguage)}</Fact>
                            {show && (<>
                                <Fact label='Seasons'>{show.number_of_seasons}</Fact>
                                <Fact label='Episodes'>{show.number_of_episodes}</Fact>
                                <Fact label='First Aired'>{formatDate(show.first_air_date, activeLanguage)}</Fact>
                                <Fact label='Last Aired'>{formatDate(show.last_air_date, activeLanguage)}</Fact>
                                {show.episode_run_time?.length > 0 && <Fact label='Episode Length'>{show.episode_run_time.join(', ')} min</Fact>}
                                <Fact label='Networks'>{names(show.networks)}</Fact>
                                <Fact label='Created By'>{names(show.created_by)}</Fact>
                            </>)}
                            {movie && movie.budget > 0 && <Fact label='Budget'>{formatMoney(movie.budget, activeLanguage)}</Fact>}
                            {movie && movie.revenue > 0 && <Fact label='Box Office'>{formatMoney(movie.revenue, activeLanguage)}</Fact>}
                            <Fact label='Genres' wide>{names(item.genres)}</Fact>
                            <Fact label='Spoken Languages' wide>{item.spoken_languages.map((l) => l.english_name).join(', ') || null}</Fact>
                            <Fact label='Countries' wide>{names(item.production_countries)}</Fact>
                            <Fact label='Studios' wide>{names(item.production_companies)}</Fact>
                        </dl>
                        {(movie?.imdb_id || item.homepage) && (
                            <div className='flex flex-wrap gap-2 pt-1'>
                                {movie?.imdb_id && <ExternalLink href={`https://www.imdb.com/title/${movie.imdb_id}`}>IMDb</ExternalLink>}
                                {item.homepage && <ExternalLink href={item.homepage}>Official Website</ExternalLink>}
                            </div>
                        )}
                    </section>

                    {extras}
                </div>
            </div>
        </div>
    )

    return show ? <WatchedProvider show={show} seasons={seasons}>{content}</WatchedProvider> : content
}

const STATUS_COLORS: Record<string, string> = {
    'Released': 'bg-emerald-500', 'Returning Series': 'bg-brand',
    'In Production': 'bg-amber-400', 'Post Production': 'bg-sky-400',
    'Planned': 'bg-sky-500', 'Ended': 'bg-muted-foreground/50', 'Canceled': 'bg-destructive',
}

function StatusBadge({ status }: { status: string }) {
    return (
        <span className='inline-flex items-center gap-1.5'>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS_COLORS[status] ?? 'bg-muted-foreground/40'}`} />
            {status}
        </span>
    )
}

function Fact({ label, wide = false, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
    if (children == null || children === '') return null
    return (
        <div className={`flex flex-col gap-0.5 min-w-0 ${wide ? 'col-span-2' : ''}`}>
            <dt className='text-[13px] text-muted-foreground'>{label}</dt>
            <dd className='text-[15px] text-foreground/90 tabular-nums wrap-break-word'>{children}</dd>
        </div>
    )
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
    return (
        <a
            href={href} target='_blank' rel='noopener noreferrer'
            className='pressable inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white/6 border border-white/10 text-sm font-medium hover:bg-white/10'
        >
            {children}
            <ArrowUpRight className='h-3.5 w-3.5 text-muted-foreground' />
        </a>
    )
}
