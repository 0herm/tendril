'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { hasCredentials } from '@/utils/auth'
import LoginClient from './client'
import Loading from './loading'

export default function LoginPage() {
    const router = useRouter()
    const [registered, setRegistered] = useState<boolean | null>(null)

    useEffect(() => {
        hasCredentials().then(setRegistered)
    }, [])
    useEffect(() => {
        if (registered !== null && !registered) router.replace('/passkey/register')
    }, [registered, router])

    return registered === null || !registered ? <Loading /> : <LoginClient />
}
