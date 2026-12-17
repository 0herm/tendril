'use client'

import { logout } from '@/utils/auth'
import AccountSidebar from '@/components/nav/accountSidebar'
import PageContainer from '@/components/pageContainer'

async function handleLogout() {
    await logout()
    window.location.assign('/passkey/login')
}

export default function AccountLayout({ children }: { children: React.ReactNode }) {
    return (
        <PageContainer className='flex flex-col sm:flex-row gap-8'>
            <AccountSidebar logoutAction={handleLogout} />
            <div className='flex-1 min-w-0'>
                {children}
            </div>
        </PageContainer>
    )
}
