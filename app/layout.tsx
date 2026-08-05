import type { Metadata, Viewport } from 'next'
import { Source_Sans_3 } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/providers'
import { Analytics } from '@vercel/analytics/next'

const sourceSans = Source_Sans_3({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    variable: '--font-source-sans',
})

export const metadata: Metadata = {
    title: { default: 'FindMyNetwork', template: '%s | FindMyNetwork' },
    description: 'Track your family, friends, and teammates in real time.',
    keywords: ['location tracking', 'family safety', 'real-time location', 'GPS tracking'],
    authors: [{ name: 'FindMyNetwork' }],
    creator: 'FindMyNetwork',
    openGraph: {
        title: 'FindMyNetwork',
        description: 'Track your family, friends, and teammates in real time.',
        type: 'website',
        locale: 'en_US',
    },
    twitter: { card: 'summary_large_image' },
    manifest: '/manifest.json',
    appleWebApp: { capable: true, statusBarStyle: 'default', title: 'FindMyNetwork' },
    formatDetection: { telephone: false },
    icons: {
        icon: [{ url: '/icons/location-pin-icon.png', type: 'image/png' }],
        shortcut: [{ url: '/icons/location-pin-icon.png', type: 'image/png' }],
        apple: [{ url: '/icons/location-pin-icon.png', type: 'image/png' }],
    },
}

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
    themeColor: [
        { media: '(prefers-color-scheme: light)', color: '#ffffff' },
        { media: '(prefers-color-scheme: dark)', color: '#1c1c1c' },
    ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={`${sourceSans.variable} font-sans`}>
                <Providers>{children}</Providers>
                <Analytics />
            </body>
        </html>
    )
}
