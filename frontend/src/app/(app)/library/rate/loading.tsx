import { PageHead } from '@/components/library/library'

export default function Loading() {
    return (
        <>
            <PageHead title='Rate' />
            <div className='grid sm:grid-cols-[260px_minmax(0,1fr)] items-center gap-4 sm:gap-10 max-w-[900px] p-4.5 sm:p-7 rounded-[22px] bg-surface-1'>
                <div className='w-[150px] sm:w-auto aspect-2/3 rounded-xl bg-muted animate-pulse' />
                <div className='flex flex-col gap-3'>
                    <div className='h-3 w-32 rounded bg-muted animate-pulse' />
                    <div className='h-9 w-3/4 rounded-lg bg-muted animate-pulse' />
                    <div className='h-16 w-full rounded-lg bg-muted/60 animate-pulse' />
                </div>
            </div>
        </>
    )
}
