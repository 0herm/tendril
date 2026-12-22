'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, ChevronsUpDown, Download, LogOut, Upload } from 'lucide-react'
import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import { getUserSettings, updateUser } from '@/utils/queries'
import { getCountries, getLanguages, getTimezones } from '@/utils/tmdbApi'
import { forgetAppSettings } from '@/utils/settings'
import { logout } from '@/utils/auth'
import { buttonClasses } from '@/ui/button'
import { Group, PageHead, ROW as row, RowText, SwitchRow, type Saving } from '@/components/library/library'
import { countryName, plural } from '@/utils/format'

type Option = [value: string, label: string]

function PickerRow({
    label,
    hint,
    value,
    options,
    onChange,
    state,
}: {
    label: string
    hint: string
    value: string
    options: Option[]
    onChange: (v: string) => void
    state?: Saving
}) {
    return (
        <label className={`${row} hover:bg-white/4 has-[select:focus-visible]:outline-2 has-[select:focus-visible]:-outline-offset-2 has-[select:focus-visible]:outline-brand`}>
            <RowText label={label} hint={hint} state={state} />
            <span className='text-[15px] text-subtle-foreground truncate max-w-[45%]'>{options.find(([v]) => v === value)?.[1] ?? value}</span>
            <ChevronsUpDown aria-hidden className='size-4 text-muted-foreground shrink-0' />
            <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className='absolute inset-0 w-full opacity-0 cursor-pointer'>
                {options.map(([v, l]) => (
                    <option key={v} value={v}>
                        {l}
                    </option>
                ))}
            </select>
        </label>
    )
}

function LinkRow({ href, label, hint }: { href: string; label: string; hint: string }) {
    return (
        <Link href={href} className={`${row} hover:bg-white/4`}>
            <RowText label={label} hint={hint} />
            <ChevronRight className='size-[18px] text-muted-foreground shrink-0' />
        </Link>
    )
}

type Editable = Pick<UserSettingsProps, 'language' | 'region' | 'timezone' | 'original_title' | 'include_adult'>

function Settings({ initial, languages, countries, timezones }: { initial: UserSettingsProps; languages: Option[]; countries: Option[]; timezones: Option[] }) {
    const [s, setS] = useState(initial)
    const [state, setState] = useState<Partial<Record<keyof Editable, Saving>>>({})
    const [importNote, setImportNote] = useState<{ text: string; error?: boolean } | null>(null)
    const file = useRef<HTMLInputElement>(null)

    async function save<K extends keyof Editable>(key: K, value: Editable[K]) {
        const prev = s[key]
        setS((x) => ({ ...x, [key]: value }))
        const { error } = await updateUser({ [key]: value })
        if (error) setS((x) => ({ ...x, [key]: prev }))
        else forgetAppSettings()
        setState((x) => ({ ...x, [key]: error ? 'error' : 'saved' }))
        setTimeout(() => setState((x) => ({ ...x, [key]: undefined })), 2000)
    }

    async function importFile(f: File) {
        if (!confirm(`Import “${f.name}”? Titles in it replace the same titles here. Nothing else is removed.`)) return
        setImportNote({ text: 'Importing…' })
        try {
            const res = await fetch('/api/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: await f.text() })
            const body = await res.json()
            if (!res.ok) throw new Error(body.error ?? 'Import failed')
            forgetAppSettings()
            setImportNote({ text: `Imported ${plural(body.titles, 'title')} and ${plural(body.listItems, 'list item')}.` })
        } catch (err) {
            setImportNote({ text: err instanceof Error ? err.message : 'Import failed', error: true })
        }
    }

    return (
        <div className='w-full flex flex-col gap-8 max-w-[720px]'>
            <Group>
                <LinkRow
                    href='/library/streaming'
                    label='Streaming services'
                    hint={`${plural(s.streaming_providers?.length ?? 0, 'service')} picked for ${countryName(s.region || 'GB')}`}
                />
                <LinkRow href='/library/notifications' label='Notifications' hint='Push, new episodes and releases' />
            </Group>

            <Group title='Content'>
                <PickerRow
                    label='Language'
                    hint='Titles and overviews from TMDB.'
                    value={s.language || 'en-GB'}
                    options={languages}
                    onChange={(v) => save('language', v)}
                    state={state.language}
                />
                <PickerRow
                    label='Region'
                    hint='Where to watch, release dates and your services.'
                    value={s.region || 'GB'}
                    options={countries}
                    onChange={(v) => save('region', v)}
                    state={state.region}
                />
                <PickerRow
                    label='Time zone'
                    hint='Air dates follow it.'
                    value={s.timezone || 'Europe/London'}
                    options={timezones}
                    onChange={(v) => save('timezone', v)}
                    state={state.timezone}
                />
            </Group>

            <Group title='Display'>
                <SwitchRow
                    label='Original titles'
                    hint='Show titles in their original language.'
                    checked={!!s.original_title}
                    onChange={(v) => save('original_title', v)}
                    state={state.original_title}
                />
                <SwitchRow
                    label='Adult content'
                    hint='Include adult titles in search and Discover.'
                    checked={!!s.include_adult}
                    onChange={(v) => save('include_adult', v)}
                    state={state.include_adult}
                />
            </Group>

            <Group title='Your data'>
                <div className={row}>
                    <RowText label='Download your data' hint='Everything you’ve tracked, your lists and settings, as a JSON file.' />
                    <a href='/api/export' download className={buttonClasses('glass', 'sm')}>
                        <Download className='size-4' />
                        Download
                    </a>
                </div>
                <div className={row}>
                    <span className='flex-1 min-w-0 flex flex-col gap-0.5'>
                        <span className='text-[15px]'>Import a backup</span>
                        <span className={`text-[13px] leading-snug ${importNote?.error ? 'text-destructive' : importNote ? 'text-brand' : 'text-muted-foreground'}`}>
                            {importNote?.text ?? 'Adds a Tendril JSON backup to this account.'}
                        </span>
                    </span>
                    <input
                        ref={file}
                        type='file'
                        accept='application/json,.json'
                        className='hidden'
                        onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) importFile(f)
                            e.target.value = ''
                        }}
                    />
                    <button type='button' onClick={() => file.current?.click()} className={buttonClasses('glass', 'sm')}>
                        <Upload className='size-4' />
                        Import
                    </button>
                </div>
            </Group>

            <Group title='Account'>
                <button
                    type='button'
                    onClick={async () => {
                        await logout()
                        window.location.assign('/passkey/login')
                    }}
                    className={`${row} w-full text-left cursor-pointer hover:bg-destructive/8`}
                >
                    <span className='flex-1 flex flex-col gap-0.5'>
                        <span className='text-[15px] text-destructive'>Sign out</span>
                        <span className='text-[13px] text-muted-foreground'>Signs you out on this device. Your data stays.</span>
                    </span>
                    <LogOut className='size-[18px] text-destructive shrink-0' />
                </button>
            </Group>
        </div>
    )
}

async function renderSettingsPage() {
    const [{ data: settings }, { data: countriesData }, { data: languagesData }, { data: timezonesData }] = await Promise.all([
        getUserSettings(),
        getCountries(),
        getLanguages(),
        getTimezones(),
    ])
    if (!settings) return <p className='text-sm text-muted-foreground'>No user found.</p>

    const languages: Option[] = (languagesData ?? [])
        .filter((l) => l.english_name)
        .sort((a, b) => a.english_name.localeCompare(b.english_name))
        .map((l) => [l.iso_639_1 === settings.language?.split('-')[0] ? settings.language : l.iso_639_1, l.english_name])
    const countries: Option[] = (countriesData ?? []).map((c): Option => [c.iso_3166_1, c.english_name || countryName(c.iso_3166_1)]).sort((a, b) => a[1].localeCompare(b[1]))
    const zones = Intl.supportedValuesOf?.('timeZone') ?? (timezonesData ?? []).flatMap((t) => t.zones)
    const timezones: Option[] = [...new Set([...zones, settings.timezone || 'Europe/London'])].sort().map((z) => [z, z.replaceAll('_', ' ')])

    return <Settings initial={settings} languages={languages} countries={countries} timezones={timezones} />
}

export default function SettingsPage() {
    return (
        <>
            <PageHead title='Settings' />
            {useLoad('settings', renderSettingsPage) ?? <Loading />}
        </>
    )
}
