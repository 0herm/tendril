'use client'

import { Segmented } from '@/ui/segmented'
import type { Sort } from '@/utils/tmdbApi'
import { displayTitle, releaseDate } from '@/utils/format'

const SORTS: { value: Sort; label: string }[] = [
    { value: 'pop', label: 'Popular' },
    { value: 'rating', label: 'Top rated' },
    { value: 'new', label: 'Newest' },
    { value: 'az', label: 'A to Z' },
]

export const SortControl = ({ value, onChange }: { value: Sort; onChange: (v: Sort) => void }) => (
    <Segmented value={value} onChange={onChange} options={SORTS} className='max-w-full' />
)

export function sortItems(items: MediaItemProps[], sort: Sort) {
    const by: Record<Sort, ((a: MediaItemProps, b: MediaItemProps) => number) | null> = {
        pop: null,
        rating: (a, b) => Number(b.vote_count >= 50) - Number(a.vote_count >= 50) || b.vote_average - a.vote_average,
        new: (a, b) => releaseDate(b).localeCompare(releaseDate(a)),
        az: (a, b) => displayTitle(a).localeCompare(displayTitle(b)),
    }
    const fn = by[sort]
    return fn ? [...items].sort(fn) : items
}
