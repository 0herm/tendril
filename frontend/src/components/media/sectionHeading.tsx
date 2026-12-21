import Link from 'next/link'
import React from 'react'

type Props = {
    children: React.ReactNode
    action?: React.ReactNode
    href?: string
    linkLabel?: string
}

export default function SectionHeading({ children, action, href, linkLabel = 'See all' }: Props) {
    return (
        <div className='flex items-baseline gap-3.5'>
            <h2 className='display font-[650] text-[19px] sm:text-[21px] leading-[1.2] min-w-0 truncate'>
                {children}
            </h2>
            {(action || href) && (
                <div className='ml-auto flex items-baseline gap-4.5 shrink-0'>
                    {action}
                    {href && (
                        <Link href={href} className='text-sm text-subtle-foreground hover:text-foreground'>
                            {linkLabel} ›
                        </Link>
                    )}
                </div>
            )}
        </div>
    )
}
