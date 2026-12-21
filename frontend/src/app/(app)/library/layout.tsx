import PageContainer from '@/components/pageContainer'

export default function LibraryLayout({ children }: { children: React.ReactNode }) {
    return <PageContainer className='pb-8'>{children}</PageContainer>
}
