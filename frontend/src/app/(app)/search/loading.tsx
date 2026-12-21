import { PageHead } from '@/components/library/library'

export default function Loading() {
    return (
        <div className='w-full px-gx pt-[calc(var(--spacing-hh)+1.25rem)]'>
            <PageHead title='Search' />
            <div className='max-w-[720px] h-13 rounded-full bg-surface-1 animate-pulse' />
        </div>
    )
}
