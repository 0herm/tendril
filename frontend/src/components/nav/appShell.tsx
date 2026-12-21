import { ViewTransition } from 'react'
import NavBar from '@/components/nav/nav'
import HeaderShell from '@/components/nav/headerShell'
import BottomNav from '@/components/nav/bottomNav'
import ScrollRestorer from '@/components/nav/scrollRestorer'

export default function AppShell({ children }: { children: React.ReactNode }) {
    return (
        <div className='relative flex flex-col w-full min-h-dvh'>
            <HeaderShell>
                <NavBar />
            </HeaderShell>
            <main className='grow w-full bg-background pb-28 sm:pb-8'>
                <ScrollRestorer />
                <ViewTransition>
                    {children}
                </ViewTransition>
            </main>
            <BottomNav />
        </div>
    )
}
