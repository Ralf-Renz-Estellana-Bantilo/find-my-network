import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
    return {
        theme_color: '#0058bd',
        background_color: '#fcf9f8',
        icons: [
            {
                purpose: 'maskable',
                sizes: '512x512',
                src: '/icons/icon512_maskable.png',
                type: 'image/png',
            },
            {
                purpose: 'any',
                sizes: '512x512',
                src: '/icons/icon512_rounded.png',
                type: 'image/png',
            },
        ],
        orientation: 'any',
        display: 'standalone',
        dir: 'auto',
        lang: 'en-PH',
        name: 'FindMyNetwork',
        short_name: 'FindMyNetwork',
        start_url: '/login',
        description: 'Track your family, friends, and teammates in real time.',
        id: 'https://find-my-network.vercel.app',
    }
}
