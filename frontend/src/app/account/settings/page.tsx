'use client'

import { useState } from 'react'
import { useFormStatus } from 'react-dom'
import { ChevronsUpDown, Download } from 'lucide-react'
import { useLoad } from '@/utils/useLoad'
import Loading from './loading'
import { getUserSettings, updateUser } from '@/utils/queries'
import { getCountries, getLanguages, getTimezones } from '@/utils/tmdbApi'
import { Button } from '@/ui/button'

type Option = [value: string, label: string]

async function renderSettingsPage() {
    const [{ data: settings }, { data: countriesData }, { data: languagesData }, { data: timezonesData }] =
        await Promise.all([getUserSettings(), getCountries(), getLanguages(), getTimezones()])

    if (!settings) {
        return <div className='text-sm text-muted-foreground p-4'>No user found.</div>
    }

    const languages: Option[] = (languagesData ?? [])
        .sort((a, b) => a.english_name.localeCompare(b.english_name))
        .map((l) => [l.iso_639_1 === settings.language?.split('-')[0] ? settings.language : l.iso_639_1, l.english_name])
    const countries: Option[] = (countriesData ?? [])
        .sort((a, b) => a.native_name.localeCompare(b.native_name))
        .map((c) => [c.iso_3166_1, c.native_name])
    const timezones: Option[] = [...new Set((timezonesData ?? []).flatMap((t) => t.zones))].sort().map((z) => [z, z.replaceAll('_', ' ')])

    return <SettingsForm settings={settings} languages={languages} countries={countries} timezones={timezones} />
}

function SettingsForm({ settings, languages, countries, timezones }: {
    settings: UserSettingsProps
    languages: Option[]
    countries: Option[]
    timezones: Option[]
}) {
    const [dirty, setDirty] = useState(false)
    const [formKey, setFormKey] = useState(0)

    async function save(formData: FormData) {
        await updateUser({
            region: formData.get('region') as string,
            language: formData.get('language') as string,
            original_title: formData.get('original_title') === 'on',
            include_adult: formData.get('include_adult') === 'on',
            timezone: formData.get('timezone') as string,
        })
        window.location.assign('/account/settings')
    }

    return (
        <div className='w-full flex flex-col gap-8 max-w-xl'>
            <h1 className='page-title'>Settings</h1>

            <form key={formKey} action={save} onChange={() => setDirty(true)} className='flex flex-col gap-8'>
                <Group title='Content' footer='Titles, overviews and release dates follow your language and region.'>
                    <PickerRow label='Language' name='language' defaultValue={settings.language || 'en-GB'} options={languages} />
                    <PickerRow label='Region' name='region' defaultValue={settings.region || 'GB'} options={countries} />
                    <PickerRow label='Time Zone' name='timezone' defaultValue={settings.timezone || 'Europe/London'} options={timezones} />
                </Group>

                <Group title='Display'>
                    <SwitchRow
                        label='Original Titles'
                        hint='Show titles in their original language.'
                        name='original_title'
                        defaultChecked={!!settings.original_title}
                    />
                    <SwitchRow
                        label='Adult Content'
                        hint='Include adult titles in search and browsing.'
                        name='include_adult'
                        defaultChecked={!!settings.include_adult}
                    />
                </Group>

                {dirty && (
                    <div
                        className={
                            'fixed inset-x-4 z-40 sm:static flex gap-2 p-2 sm:p-0 rounded-[22px] sm:rounded-none ' +
                            'bg-surface-2/90 sm:bg-transparent backdrop-blur-2xl sm:backdrop-blur-none border border-white/10 sm:border-0 ' +
                            'shadow-float sm:shadow-none animate-[rise-in_360ms_var(--ease-spring)_both]'
                        }
                        style={{ bottom: 'calc(max(0.75rem, env(safe-area-inset-bottom, 0px) - 12px) + 4.75rem)' }}
                    >
                        <Button
                            type='button'
                            variant='ghost'
                            size='lg'
                            className='flex-1 rounded-2xl'
                            onClick={() => { setDirty(false); setFormKey((k) => k + 1) }}
                        >
                            Discard
                        </Button>
                        <SaveButton />
                    </div>
                )}
            </form>

            <Group title='Your Data'>
                <a href='/api/export' download className='flex items-center gap-3 px-4 min-h-[3.25rem] hover:bg-white/4 transition-colors'>
                    <span className='flex-1 text-[15px]'>Export Watch History</span>
                    <span className='text-[15px] text-muted-foreground'>CSV</span>
                    <Download className='h-4 w-4 text-muted-foreground shrink-0' />
                </a>
            </Group>
        </div>
    )
}

function SaveButton() {
    const { pending } = useFormStatus()
    return (
        <Button type='submit' size='lg' className='flex-[2] rounded-2xl' disabled={pending}>
            {pending ? 'Saving…' : 'Save Changes'}
        </Button>
    )
}

function Group({ title, footer, children }: { title: string; footer?: string; children: React.ReactNode }) {
    return (
        <section className='flex flex-col gap-2'>
            <h2 className='px-4 text-[13px] font-medium text-muted-foreground'>{title}</h2>
            <div className='rounded-2xl bg-surface-1 border border-white/6 overflow-hidden divide-y divide-white/6'>
                {children}
            </div>
            {footer && <p className='px-4 text-[13px] leading-snug text-muted-foreground'>{footer}</p>}
        </section>
    )
}

function PickerRow({ label, name, defaultValue, options }: {
    label: string
    name: string
    defaultValue: string
    options: Option[]
}) {
    const [value, setValue] = useState(defaultValue)
    const shown = options.find(([v]) => v === value)?.[1] ?? value

    return (
        <label
            className={
                'relative flex items-center gap-3 px-4 min-h-[3.25rem] hover:bg-white/4 transition-colors ' +
                'has-[select:focus-visible]:outline-2 has-[select:focus-visible]:-outline-offset-2 has-[select:focus-visible]:outline-brand'
            }
        >
            <span className='flex-1 text-[15px]'>{label}</span>
            <span className='text-[15px] text-muted-foreground truncate max-w-[55%]'>{shown}</span>
            <ChevronsUpDown aria-hidden className='h-4 w-4 text-muted-foreground shrink-0' />
            <select
                name={name}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className='absolute inset-0 w-full opacity-0 cursor-pointer'
            >
                {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
        </label>
    )
}

function SwitchRow({ label, hint, name, defaultChecked }: {
    label: string
    hint: string
    name: string
    defaultChecked: boolean
}) {
    return (
        <label className='flex items-center gap-4 px-4 py-3 min-h-[3.25rem] cursor-pointer select-none hover:bg-white/4 transition-colors'>
            <span className='flex-1 flex flex-col gap-0.5'>
                <span className='text-[15px]'>{label}</span>
                <span className='text-[13px] text-muted-foreground leading-snug'>{hint}</span>
            </span>
            <input type='checkbox' role='switch' name={name} defaultChecked={defaultChecked} className='peer sr-only' />
            <span
                aria-hidden
                className={
                    'relative h-[31px] w-[51px] shrink-0 rounded-full bg-white/16 transition-colors duration-300 peer-checked:bg-brand ' +
                    'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand ' +
                    'after:absolute after:top-0.5 after:left-0.5 after:size-[27px] after:rounded-full after:bg-white after:shadow-md ' +
                    'after:transition-transform after:duration-300 after:ease-spring peer-checked:after:translate-x-5'
                }
            />
        </label>
    )
}

export default function SettingsPage() {
    return useLoad('settings', renderSettingsPage) ?? <Loading />
}
