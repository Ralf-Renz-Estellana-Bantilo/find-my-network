'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { IconMapPin, IconBell, IconShield, IconChevronRight, IconCheck } from '@tabler/icons-react'
import { cn } from '@/lib/utils'

const steps = [
    {
        id: 'location',
        icon: <IconMapPin className="h-8 w-8" />,
        title: 'Enable Location',
        description:
            'FindMyNetwork needs your location to show you on the map and let your groups track you in real time. Your location is only visible to your group members.',
        color: '#0058bd',
        bg: 'bg-primary/10',
        iconColor: 'text-primary',
        permission: 'geolocation',
    },
    {
        id: 'notifications',
        icon: <IconBell className="h-8 w-8" />,
        title: 'Enable Notifications',
        description:
            'Get notified when family members arrive home, when someone joins your group, or in case of an SOS alert. You control which notifications you receive.',
        color: '#3ecf8e',
        bg: 'bg-primary/10',
        iconColor: 'text-primary-deep',
        permission: 'notifications',
    },
    {
        id: 'privacy',
        icon: <IconShield className="h-8 w-8" />,
        title: 'Your Privacy',
        description:
            'You always control your location sharing. Pause or stop sharing at any time. Your data is encrypted and never sold to third parties.',
        color: '#b51b15',
        bg: 'bg-tertiary/10',
        iconColor: 'text-tertiary',
        permission: null,
    },
]

export default function OnboardingPage() {
    const router = useRouter()
    const [currentStep, setCurrentStep] = useState(0)
    // eslint-disable-next-line no-unused-vars
    const [granted, setGranted] = useState<Record<string, boolean>>({})

    const step = steps[currentStep]
    const isLast = currentStep === steps.length - 1

    const handlePermission = async () => {
        if (step.permission === 'geolocation') {
            try {
                await new Promise<GeolocationPosition>((resolve, reject) =>
                    navigator.geolocation.getCurrentPosition(resolve, reject)
                )
                setGranted((prev) => ({ ...prev, geolocation: true }))
            } catch {
                setGranted((prev) => ({ ...prev, geolocation: false }))
            }
        } else if (step.permission === 'notifications') {
            const result = await Notification.requestPermission()
            setGranted((prev) => ({ ...prev, notifications: result === 'granted' }))
        }
        handleNext()
    }

    const handleNext = () => {
        if (isLast) {
            router.push('/')
        } else {
            setCurrentStep((s) => s + 1)
        }
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-between bg-gradient-to-b from-surface-container-low to-background px-6 py-12">
            {/* Progress */}
            <div className="flex w-full max-w-sm gap-2">
                {steps.map((_, i) => (
                    <div
                        key={i}
                        className={cn(
                            'h-1 flex-1 rounded-full transition-all duration-300',
                            i <= currentStep ? 'bg-primary' : 'bg-outline-variant'
                        )}
                    />
                ))}
            </div>

            <AnimatePresence mode="wait">
                <motion.div
                    key={currentStep}
                    initial={{ opacity: 0, x: 40 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -40 }}
                    className="flex w-full max-w-sm flex-col items-center gap-5 text-center"
                >
                    <div
                        className={cn(
                            'flex h-24 w-24 items-center justify-center rounded-3xl shadow-level-2',
                            step.bg
                        )}
                    >
                        <span className={step.iconColor}>{step.icon}</span>
                    </div>

                    <div className="space-y-3">
                        <h1 className="text-headline-sm font-bold">{step.title}</h1>
                        <p className="text-body-md leading-relaxed text-muted-foreground">
                            {step.description}
                        </p>
                    </div>
                </motion.div>
            </AnimatePresence>

            <div className="w-full max-w-sm space-y-3">
                <Button
                    size="xl"
                    className="w-full gap-2"
                    onClick={step.permission ? handlePermission : handleNext}
                >
                    {step.permission ? (
                        <>
                            Allow {step.title.replace('Enable ', '')}
                            <IconChevronRight className="h-5 w-5" />
                        </>
                    ) : (
                        <>
                            Get Started
                            <IconCheck className="h-5 w-5" />
                        </>
                    )}
                </Button>

                {step.permission && (
                    <Button
                        variant="ghost"
                        className="w-full text-muted-foreground"
                        onClick={handleNext}
                    >
                        Skip for now
                    </Button>
                )}
            </div>
        </div>
    )
}
