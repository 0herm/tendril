import type { Rpc } from '../../worker/rpc'
import { postJson } from './api'

type Args<K extends keyof Rpc> = Parameters<Rpc[K]> extends [unknown, ...infer A] ? A : never

const call = <K extends keyof Rpc>(name: K) =>
    async (...args: Args<K>): Promise<Awaited<ReturnType<Rpc[K]>>> => (await postJson(`/api/rpc/${name}`, args)).json()

export const getUserSettings = call('getUserSettings')
export const getVapidPublicKey = call('getVapidPublicKey')
export const updateUser = call('updateUser')
export const getNotifications = call('getNotifications')
export const getDefaultListState = call('getDefaultListState')
export const addMedia = call('addMedia')
export const removeMedia = call('removeMedia')
export const addWatched = call('addWatched')
export const removeWatched = call('removeWatched')
export const getAllWatched = call('getAllWatched')
export const getWatchedById = call('getWatchedById')
export const updateWatched = call('updateWatched')
export const setRating = call('setRating')
export const getUnratedWatched = call('getUnratedWatched')
export const getContinueWatching = call('getContinueWatching')
