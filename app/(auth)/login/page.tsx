import { signIn } from '@/lib/auth'
import { Button } from '@/components/ui/button'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'

export const metadata = { title: 'Sign In' }

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ callbackUrl?: string; error?: string }>
}) {
    const session = await auth()
    if (session) redirect('/')

    const { callbackUrl, error } = await searchParams

    return (
        <div className="flex min-h-screen flex-col items-center justify-between bg-background px-6 py-12 pt-1">
            {/* Background map decoration */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute inset-0 opacity-[0.08] dark:opacity-50">
                    <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
                        <defs>
                            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                                <path
                                    className="stroke-slate-400 dark:stroke-slate-500"
                                    d="M 40 0 L 0 0 0 40"
                                    fill="none"
                                    strokeWidth="0.5"
                                />
                            </pattern>
                        </defs>
                        <rect width="100%" height="100%" fill="url(#grid)" />
                    </svg>
                </div>
                {/* Decorative blobs */}
                <div className="absolute -left-20 -top-20 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
                <div className="absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
            </div>

            <div className="z-10 flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-10">
                {/* Logo */}
                <div className="mb-12 flex flex-col items-center">
                    <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-[28px] bg-primary shadow-fab">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="white">
                            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                        </svg>
                    </div>
                    <h1 className="text-headline-md font-bold text-foreground">FindMyNetwork</h1>
                    <p className="mt-2 text-center text-body-md text-foreground">
                        Track your family, friends, and teammates in real time.
                    </p>
                </div>

                {/* Auth */}
                <div className="space-y-4">
                    {error && (
                        <div className="rounded-lg border border-destructive/20 bg-destructive/10 p-3">
                            <p className="text-center text-sm text-destructive">
                                {error === 'OAuthSignin'
                                    ? 'Error connecting to Google. Please try again.'
                                    : 'Authentication failed. Please try again.'}
                            </p>
                        </div>
                    )}

                    <form
                        action={async () => {
                            'use server'
                            await signIn('google', { redirectTo: callbackUrl || '/' })
                        }}
                    >
                        <button
                            type="submit"
                            className="flex h-14 w-full items-center justify-center gap-3 rounded-xl border-2 border-outline-variant bg-background text-base font-medium shadow-level-1 transition-colors hover:bg-hairline-cool hover:text-background"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24">
                                <path
                                    fill="#4285F4"
                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                />
                                <path
                                    fill="#34A853"
                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                />
                                <path
                                    fill="#FBBC05"
                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                />
                                <path
                                    fill="#EA4335"
                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                />
                            </svg>
                            Continue with Google
                        </button>
                    </form>

                    <p className="text-center text-label-md text-muted-foreground">
                        By continuing, you agree to our{' '}
                        <a href="#" className="text-primary hover:underline">
                            terms
                        </a>{' '}
                        and acknowledge our{' '}
                        <a href="#" className="text-primary hover:underline">
                            data practices
                        </a>
                        .
                    </p>
                </div>
            </div>

            {/* Bottom branding */}
            <div className="relative z-10 text-center">
                <p className="text-label-md text-muted-foreground">
                    Privacy Policy · Terms of Service
                </p>
            </div>
        </div>
    )
}
