'use client'

import { useSearchParams } from 'next/navigation'
import GenrePage from '@/components/discover/genrePage'
import PageContainer from '@/components/pageContainer'

export default function Page() {
    const params = useSearchParams()
    return (
        <PageContainer>
            <GenrePage genreId={Number(params.get('genre'))} name={params.get('name') ?? undefined} kind='movie' />
        </PageContainer>
    )
}
