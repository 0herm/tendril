'use client'

import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/ui/button'
import { useWatched } from '@/components/watched/watchedContext'
import { getSeasonEpisodes } from '@/utils/tmdbApi'
import { daysUntil, fmtDate, formatRuntime, plural, tmdbImg } from '@/utils/format'

const aired = (e: Episode) => !!e.air_date && daysUntil(e.air_date) <= 0
const FULL_ROW = 'grid-cols-[112px_minmax(0,1fr)_auto] sm:grid-cols-[208px_minmax(0,1fr)_auto] gap-3.5 sm:gap-6 py-3.5 sm:py-4.5 '

export default function Episodes({
    show,
    upNext,
    onEpisodes,
}: {
    show: ShowDetailsProps
    upNext: { season: number; episode: number } | null
    onEpisodes?: (eps: Episode[]) => void
}) {
    const ctx = useWatched()
    const seasons = show.seasons.filter((s) => s.season_number > 0)
    const lastAired = seasons.filter((s) => ctx?.airedEpisodeCount(s.season_number)).at(-1) ?? seasons[0]
    const [picked, setSelected] = useState<number | null>(null)
    const selected = picked ?? upNext?.season ?? lastAired?.season_number ?? 1
    const [episodes, setEpisodes] = useState<Episode[] | null>(null)

    useEffect(() => {
        let live = true
        setEpisodes(null)
        getSeasonEpisodes(show.id, selected).then(({ data }) => {
            if (!live) return
            setEpisodes(data?.episodes ?? [])
            onEpisodes?.(data?.episodes ?? [])
        })
        return () => {
            live = false
        }
    }, [show.id, selected])

    if (!ctx || !seasons.length) return null
    const season = seasons.find((s) => s.season_number === selected) ?? seasons[0]
    const airedCount = ctx.airedEpisodeCount(season.season_number)
    const upTo = ctx.watchedCount(season.season_number)
    const allDone = airedCount > 0 && upTo >= airedCount
    const compact = !!episodes && !episodes.some((e) => e.still_path || e.overview)

    return (
        <section id='episodes' className='max-w-[1080px]'>
            <div className='flex flex-wrap items-center gap-x-4.5 gap-y-3.5 mb-2'>
                <h2 className='display font-[650] text-[19px] sm:text-[21px] leading-[1.2]'>Episodes</h2>
                <div role='group' aria-label='Season' className='flex gap-0.5 max-w-full overflow-x-auto noscroll p-[3px] rounded-full bg-surface-1'>
                    {seasons.map((s) => {
                        const n = ctx.airedEpisodeCount(s.season_number)
                        const done = n > 0 && ctx.watchedCount(s.season_number) >= n
                        return (
                            <button
                                key={s.season_number}
                                type='button'
                                aria-pressed={s.season_number === season.season_number}
                                onClick={() => setSelected(s.season_number)}
                                className={
                                    'shrink-0 inline-flex items-center gap-[5px] h-8 px-[13px] rounded-full text-sm font-medium cursor-pointer ' +
                                    'text-subtle-foreground hover:text-foreground aria-pressed:bg-surface-3 aria-pressed:text-foreground'
                                }
                            >
                                {seasons.length > 6 ? 'S' : 'Season '}
                                {s.season_number}
                                {done && <Check className='size-[13px] text-brand' strokeWidth={3} />}
                            </button>
                        )
                    })}
                </div>
            </div>

            <div className='flex flex-wrap items-center gap-x-4 gap-y-2.5 pt-2 pb-3.5 text-sm text-muted-foreground'>
                <span>
                    {season.name}
                    {season.air_date ? ` · ${season.air_date.slice(0, 4)}` : ''} · {plural(season.episode_count, 'episode')} · {upTo} of {airedCount} watched
                </span>
                {airedCount > 0 && (
                    <Button variant='glass' size='sm' className='sm:ml-auto' onClick={() => ctx.setSeason(season.season_number, !allDone)}>
                        {allDone ? 'Unmark season' : `Mark season ${season.season_number} watched`}
                    </Button>
                )}
            </div>

            <div className='flex flex-col'>
                {episodes === null
                    ? Array.from({ length: 4 }, (_, i) => <div key={i} className='h-[100px] border-t border-border animate-pulse bg-surface-1/40' />)
                    : episodes.map((e) => {
                          const out = aired(e)
                          const on = out && ctx.isWatched(season.season_number, e.episode_number)
                          const next = upNext?.season === season.season_number && upNext.episode === e.episode_number
                          return (
                              <div
                                  key={e.episode_number}
                                  className={
                                      'grid items-center border-t border-border ' +
                                      (compact ? 'grid-cols-[minmax(0,1fr)_auto] gap-6 py-3.5 ' : FULL_ROW) +
                                      (out ? '' : 'opacity-50')
                                  }
                              >
                                  {!compact &&
                                      (e.still_path ? (
                                          <img
                                              src={tmdbImg(e.still_path, 'w300')}
                                              srcSet={`${tmdbImg(e.still_path, 'w300')} 1x, ${tmdbImg(e.still_path, 'w780')} 2x`}
                                              alt=''
                                              loading='lazy'
                                              className='w-full aspect-video rounded-lg object-cover bg-surface-2 ring-1 ring-border'
                                          />
                                      ) : (
                                          <div className='w-full aspect-video rounded-lg grid place-items-center bg-surface-2 ring-1 ring-border text-xs text-muted-foreground'>
                                              No image
                                          </div>
                                      ))}
                                  <div className='min-w-0'>
                                      <b className='block text-sm sm:text-[15px] font-semibold leading-[1.35]'>
                                          <span className='mr-1.5 text-muted-foreground font-medium tabular-nums'>{e.episode_number}</span>
                                          {e.name}
                                      </b>
                                      <small className='block mt-[3px] text-[13px] text-muted-foreground'>
                                          {next && (
                                              <>
                                                  <em className='not-italic font-semibold text-brand'>Up next</em> ·{' '}
                                              </>
                                          )}
                                          {out ? fmtDate(e.air_date) : `Airs ${e.air_date ? fmtDate(e.air_date) : 'later'}`}
                                          {e.runtime ? ` · ${formatRuntime(e.runtime)}` : ''}
                                      </small>
                                      {e.overview && <p className='max-sm:hidden mt-2 max-w-[68ch] text-sm leading-normal text-subtle-foreground line-clamp-2'>{e.overview}</p>}
                                  </div>
                                  <button
                                      type='button'
                                      disabled={!out}
                                      aria-pressed={on}
                                      aria-label={`${on ? 'Unmark' : 'Mark'} episode ${e.episode_number} watched`}
                                      title={!out ? 'Not out yet' : on ? 'Watched' : 'Mark watched'}
                                      onClick={() => ctx.setEpisode(season.season_number, e.episode_number, !on)}
                                      className={
                                          'grid place-items-center size-9 rounded-full cursor-pointer transition-[background-color,box-shadow,color] duration-200 ' +
                                          'text-muted-foreground shadow-[inset_0_0_0_1.5px_oklch(1_0_0/0.28)] enabled:hover:text-foreground ' +
                                          'enabled:hover:shadow-[inset_0_0_0_1.5px_var(--foreground)] disabled:cursor-default disabled:opacity-35 ' +
                                          'aria-pressed:bg-brand aria-pressed:text-brand-foreground aria-pressed:shadow-none'
                                      }
                                  >
                                      <Check className='size-4' strokeWidth={2.5} />
                                  </button>
                              </div>
                          )
                      })}
            </div>
        </section>
    )
}
