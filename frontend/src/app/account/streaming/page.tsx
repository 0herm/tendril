'use client'

import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import { getUserSettings, updateUser } from '@/utils/queries'
import { getWatchProviders } from '@/utils/tmdbApi'
import StreamingClient from './client'

async function renderStreamingPage() {
    const [{ data: settings }, { data: movieProviders }, { data: tvProviders }] = await Promise.all([
        getUserSettings(),
        getWatchProviders('movie'),
        getWatchProviders('tv'),
    ])

    const providerMap = new Map<number, WatchProvider>()
    for (const p of [...(movieProviders ?? []), ...(tvProviders ?? [])]) {
        if (!providerMap.has(p.provider_id)) providerMap.set(p.provider_id, p)
    }
    const providers = Array.from(providerMap.values()).sort((a, b) => a.display_priority - b.display_priority)

    async function saveAction(ids: number[]) {
        await updateUser({ streaming_providers: ids })
    }

    return (
        <StreamingClient
            providers={providers}
            saved={settings?.streaming_providers ?? []}
            saveAction={saveAction}
        />
    )
}

export default function StreamingPage() {
    return useLoad('streaming', renderStreamingPage) ?? <Loading />
}
