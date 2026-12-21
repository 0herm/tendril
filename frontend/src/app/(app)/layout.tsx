import AppShell from '@/components/nav/appShell'

export default function AppLayout({ children }: { children: React.ReactNode }) {
    return <AppShell>{children}</AppShell>
}
