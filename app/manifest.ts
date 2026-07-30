import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'FindMyNetwork',
        short_name: 'FindMyNetwork',
        description: 'Track your family, friends, and teammates in real time.',
        start_url: '/',
        display: 'standalone',
        background_color: '#fcf9f8',
        theme_color: '#0058bd',
        orientation: 'portrait',
        icons: [
            {
                src: '/icons/icon-72.png',
                sizes: '72x72',
                type: 'image/png',
                purpose: 'maskable any',
            },
            {
                src: '/icons/icon-96.png',
                sizes: '96x96',
                type: 'image/png',
                purpose: 'maskable any',
            },
            {
                src: '/icons/icon-128.png',
                sizes: '128x128',
                type: 'image/png',
                purpose: 'maskable any',
            },
            {
                src: '/icons/icon-144.png',
                sizes: '144x144',
                type: 'image/png',
                purpose: 'maskable any',
            },
            {
                src: '/icons/icon-152.png',
                sizes: '152x152',
                type: 'image/png',
                purpose: 'maskable any',
            },
            {
                src: '/icons/icon-192.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'maskable any',
            },
            {
                src: '/icons/icon-384.png',
                sizes: '384x384',
                type: 'image/png',
                purpose: 'maskable any',
            },
            {
                src: '/icons/icon-512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable any',
            },
        ],
        categories: ['navigation', 'productivity', 'utilities'],
        shortcuts: [
            {
                name: 'Open Map',
                url: '/map',
                icons: [{ src: '/icons/icon-96.png', sizes: '96x96' }],
            },
            {
                name: 'My Groups',
                url: '/groups',
                icons: [{ src: '/icons/icon-96.png', sizes: '96x96' }],
            },
        ],
    }
}
