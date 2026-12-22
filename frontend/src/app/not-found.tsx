'use client'

import Link from 'next/link'
import { Home, Library, Search } from 'lucide-react'
import PageContainer from '@/components/pageContainer'
import AppShell from '@/components/nav/appShell'
import MediaSection from '@/components/media/mediaSection'
import { buttonClasses } from '@/ui/button'
import { useLoad } from '@/utils/useLoad'
import { getTrending } from '@/utils/tmdbApi'

function Trending() {
    const trending = useLoad('404-trending', async () => (await getTrending()).data)
    return trending ? <MediaSection title='Trending this week' items={trending} /> : null
}

export function NotFoundContent() {
    return (
        <PageContainer className='flex flex-col gap-sec pb-8'>
            <div className='max-w-[620px]'>
                <p className='label mb-3'>Error 404</p>
                <h1 className='page-title'>Nothing’s showing here</h1>
                <p className='mt-4 text-[15px] sm:text-base leading-relaxed text-subtle-foreground'>
                    That link doesn’t lead anywhere in Tendril. It may be old, mistyped, or for a title TMDB no longer lists.
                </p>
                <div className='flex flex-wrap gap-2.5 mt-7'>
                    <Link href='/' className={buttonClasses('default')}>
                        <Home className='size-[18px]' />
                        Go home
                    </Link>
                    <Link href='/search' className={buttonClasses('glass')}>
                        <Search className='size-[18px]' />
                        Search titles
                    </Link>
                    <Link href='/library' className={buttonClasses('glass')}>
                        <Library className='size-[18px]' />
                        Your library
                    </Link>
                </div>
            </div>
            <Trending />
        </PageContainer>
    )
}

export default function NotFound() {
    return (
        <AppShell>
            <NotFoundContent />
        </AppShell>
    )
}
