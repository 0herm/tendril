import type { Metadata, Viewport } from 'next'
import './globals.css'
import { Archivo, Inter } from 'next/font/google'

import ServiceWorkerRegistrar from '@/components/pwa/serviceWorkerRegistrar'

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter', preload: false })
const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], display: 'swap', variable: '--font-archivo' })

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
        <html lang='en' className={`dark bg-background ${inter.variable} ${archivo.variable}`}>
            <head>
                <link rel='preconnect' href='https://image.tmdb.org' />
            </head>
            <body className='w-screen min-h-dvh m-0 p-0 font-sans antialiased wrap-break-word leading-normal tracking-normal'>
                <ServiceWorkerRegistrar />
                {children}
            </body>
        </html>
    )
}
