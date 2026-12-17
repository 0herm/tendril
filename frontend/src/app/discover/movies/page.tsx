'use client'

import { useSearchParams } from 'next/navigation'
import GenrePage from '@/components/discover/genrePage'
import PageContainer from '@/components/pageContainer'

export default function Page() {
    const params = useSearchParams()
    const genre = params.get('genre')
    const name = params.get('name') ?? undefined
    return (
        <PageContainer>
            <GenrePage genreId={Number(genre)} name={name} defaultName='Movies' typeLabel='Movies' kind='movie' />
        </PageContainer>
    )
}
