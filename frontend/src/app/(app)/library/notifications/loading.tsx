import { PageHead } from '@/components/library/library'

export default function Loading() {
    return (
        <div className='max-w-[760px]'>
            <PageHead title='Notifications' />
            <div className='flex flex-col gap-8'>
                {[2, 3].map((rows) => (
                    <div key={rows} className='flex flex-col gap-2.5'>
                        <div className='h-5 w-40 rounded bg-muted animate-pulse' />
                        <div className='rounded-2xl bg-surface-1 h-[calc(var(--r)*3.25rem)] animate-pulse' style={{ '--r': rows } as React.CSSProperties} />
                    </div>
                ))}
            </div>
        </div>
    )
}
