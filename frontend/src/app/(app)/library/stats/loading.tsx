import { PageHead } from '@/components/library/library'

export default function Loading() {
    return (
        <>
            <PageHead title='Stats' />
            <div className='h-[54px] sm:h-[86px] w-64 max-w-full rounded-xl bg-muted animate-pulse' />
            <div className='mt-3 h-5 w-96 max-w-full rounded bg-muted/70 animate-pulse' />
            <div className='mt-12 flex flex-col gap-2 max-w-[640px]'>
                {Array.from({ length: 6 }, (_, i) => (
                    <div key={i} className='h-6 rounded bg-muted/60 animate-pulse' style={{ width: `${90 - i * 12}%` }} />
                ))}
            </div>
        </>
    )
}
