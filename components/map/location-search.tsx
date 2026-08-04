'use client'

import { useRef, useState } from 'react'
import { Autocomplete } from '@react-google-maps/api'
import { IconSearch, IconX } from '@tabler/icons-react'
import { cn } from '@/lib/utils'

interface LocationSearchProps {
    // eslint-disable-next-line no-unused-vars
    onPlaceSelected: (place: {
        latitude: number
        longitude: number
        address: string
        name: string
    }) => void
    className?: string
}

export function LocationSearch({ onPlaceSelected, className }: LocationSearchProps) {
    const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null)
    const inputRef = useRef<HTMLInputElement | null>(null)
    const [value, setValue] = useState('')

    const handlePlaceChanged = () => {
        const place = autocompleteRef.current?.getPlace()
        if (!place?.geometry?.location) return
        const lat = place.geometry.location.lat()
        const lng = place.geometry.location.lng()
        const address = place.formatted_address || place.name || ''
        const name = place.name || address
        setValue(address)
        onPlaceSelected({ latitude: lat, longitude: lng, address, name })
    }

    return (
        <div
            className={cn(
                'glass flex items-center gap-2 rounded-full pl-3 pr-2 shadow-level-2',
                className
            )}
        >
            <IconSearch className="h-4 w-4 text-muted-foreground" />
            <Autocomplete
                onLoad={(ac) => {
                    autocompleteRef.current = ac
                }}
                onPlaceChanged={handlePlaceChanged}
                options={{ fields: ['geometry', 'formatted_address', 'name'] }}
                className="flex-1"
            >
                <input
                    ref={inputRef}
                    type="text"
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    placeholder="Search a location..."
                    className="h-10 w-full bg-transparent text-body-md text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
            </Autocomplete>
            {value && (
                <button
                    onClick={() => {
                        setValue('')
                        if (inputRef.current) inputRef.current.value = ''
                        inputRef.current?.focus()
                    }}
                    className="rounded-full p-1 text-muted-foreground hover:bg-hairline-cool"
                    aria-label="Clear search"
                    type="button"
                >
                    <IconX className="h-4 w-4" />
                </button>
            )}
        </div>
    )
}
