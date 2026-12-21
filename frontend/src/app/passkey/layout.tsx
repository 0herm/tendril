import type { ReactNode } from 'react'

export default function PasskeyLayout({ children }: { children: ReactNode }) {
    return (
        <div className='fixed inset-0 bg-background flex flex-col items-center justify-center'>
            {children}
        </div>
    )
}
