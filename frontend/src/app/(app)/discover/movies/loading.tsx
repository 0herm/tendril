import PageContainer from '@/components/pageContainer'
import { GridSkeleton } from '@/components/library/library'

export default function Loading() {
    return (
        <PageContainer>
            <GridSkeleton title='' />
        </PageContainer>
    )
}
