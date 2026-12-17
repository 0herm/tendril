import React from 'react'

type Props = {
    children: React.ReactNode
    count?: number | string
    action?: React.ReactNode
    eyebrow?: boolean
}

export default function SectionHeading({ children, count, action, eyebrow = false }: Props) {
    return (
        <div className='flex items-center gap-2'>
            <h2
                className={eyebrow
                    ? 'text-[11px] font-bold tracking-[0.1em] uppercase text-muted-foreground min-w-0 truncate'
                    : 'display text-xl sm:text-[1.375rem] leading-tight text-foreground min-w-0 truncate'}
            >
                {children}
            </h2>
            {count != null && (
                <span className='text-[11px] text-muted-foreground tabular-nums font-medium shrink-0'>{count}</span>
            )}
            {action && <div className='ml-auto shrink-0'>{action}</div>}
        </div>
    )
}

export function SkeletonHeading({ width }: { width: string }) {
    return (
        <div className='flex items-center gap-2'>
            <div className={`h-5 ${width} bg-muted animate-pulse rounded-md shrink-0`} />
        </div>
    )
}
