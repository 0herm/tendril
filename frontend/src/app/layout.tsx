import type { Metadata, Viewport } from 'next'
import './globals.css'
import { ViewTransition } from 'react'
import { Inter } from 'next/font/google'

import NavBar from '@/components/nav/nav'
import HeaderShell from '@/components/nav/headerShell'
import BottomNav from '@/components/nav/bottomNav'
import Footer from '@/components/nav/footer'
import ScrollRestorer from '@/components/nav/scrollRestorer'
import ServiceWorkerRegistrar from '@/components/pwa/serviceWorkerRegistrar'

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter', preload: false })

export const metadata: Metadata = {
    title: 'Tendril',
    description: 'Movie tracker',
    appleWebApp: {
        capable: true,
        statusBarStyle: 'black-translucent',
        title: 'Tendril',
        startupImage: '/images/logo/logo_512.png',
    },
    icons: {
        apple: '/images/logo/logo_192.png',
    },
}

export const viewport: Viewport = {
    themeColor: '#020202',
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang='en' className={`dark bg-background ${inter.variable}`}>
            <head>
                <link rel='preconnect' href='https://image.tmdb.org' />
            </head>
            <body className='w-screen min-h-dvh m-0 p-0 font-sans antialiased wrap-break-word leading-normal tracking-normal'>
                <div className='relative flex flex-col w-full min-h-dvh'>
                    <ServiceWorkerRegistrar />
                    <HeaderShell>
                        <NavBar />
                    </HeaderShell>
                    <main className='grow w-full bg-background pb-28 sm:pb-8'>
                        <ScrollRestorer />
                        <ViewTransition>
                            {children}
                        </ViewTransition>
                    </main>
                    <footer className='border-t border-border hidden sm:block'>
                        <Footer />
                    </footer>
                    <BottomNav />
                </div>
            </body>
        </html>
    )
}
