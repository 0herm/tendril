'use client'

import { useLoad } from '@/utils/useLoad'
import { getAmbientColor } from '@/utils/ambient'

async function renderAmbientStyle({ scope, path }: { scope: number; path: string | null | undefined }) {
    const ambient = await getAmbientColor(path)
    if (!ambient) return null
    return <style>{`[data-ambient="${scope}"]{--ambient:${ambient}}`}</style>
}

export default function AmbientStyle(props: { scope: number; path: string | null | undefined }) {
    return useLoad(`ambient:${props.path}`, () => renderAmbientStyle(props)) ?? null
}
