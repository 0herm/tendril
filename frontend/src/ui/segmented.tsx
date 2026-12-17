'use client'

import * as React from 'react'

interface SegmentedOption<T extends string> {
    value: T
    label: React.ReactNode
}

interface SegmentedProps<T extends string> {
    options: SegmentedOption<T>[]
    value: T
    onChange: (value: T) => void
    className?: string
}

function Segmented<T extends string>({ options, value, onChange, className = '' }: SegmentedProps<T>) {
    const index = Math.max(0, options.findIndex((o) => o.value === value))
    return (
        <div
            role='tablist'
            className={`relative inline-grid auto-cols-fr grid-flow-col p-0.5 rounded-full bg-white/8 ${className}`}
        >
            <div
                aria-hidden
                className='absolute top-0.5 bottom-0.5 rounded-full bg-white/16 shadow-sm transition-transform duration-500 ease-spring'
                style={{ width: `calc((100% - 0.25rem) / ${options.length})`, transform: `translateX(${index * 100}%)`, left: '0.125rem' }}
            />
            {options.map((option) => (
                <button
                    key={option.value}
                    role='tab'
                    aria-selected={option.value === value}
                    onClick={() => onChange(option.value)}
                    className={
                        'relative z-10 h-8 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer ' +
                        (option.value === value ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')
                    }
                >
                    {option.label}
                </button>
            ))}
        </div>
    )
}

export { Segmented }
