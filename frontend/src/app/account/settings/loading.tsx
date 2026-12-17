function Group({ rows, tall = false }: { rows: number; tall?: boolean }) {
    return (
        <div className='flex flex-col gap-2'>
            <div className='mx-4 h-3 w-16 bg-muted animate-pulse rounded' />
            <div className='rounded-2xl bg-surface-1 border border-white/6 overflow-hidden divide-y divide-white/6'>
                {Array.from({ length: rows }, (_, i) => (
                    <div key={i} className={`flex items-center justify-between px-4 ${tall ? 'min-h-16' : 'min-h-[3.25rem]'}`}>
                        <div className='h-3.5 w-24 bg-muted animate-pulse rounded' />
                        <div className={tall ? 'h-[31px] w-[51px] bg-muted animate-pulse rounded-full' : 'h-3.5 w-28 bg-muted animate-pulse rounded'} />
                    </div>
                ))}
            </div>
        </div>
    )
}

export default function Loading() {
    return (
        <div className='w-full flex flex-col gap-8 max-w-xl'>
            <div className='h-9 w-36 bg-muted animate-pulse rounded-lg' />
            <Group rows={3} />
            <Group rows={2} tall />
            <Group rows={1} />
        </div>
    )
}
