import type { Rpc } from '../../worker/rpc'
import { postJson } from './api'

type Args<K extends keyof Rpc> = Parameters<Rpc[K]> extends [unknown, ...infer A] ? A : never

const call =
    <K extends keyof Rpc>(name: K) =>
    async (...args: Args<K>): Promise<Awaited<ReturnType<Rpc[K]>>> =>
        (await postJson(`/api/rpc/${name}`, args)).json()

export const getUserSettings = call('getUserSettings')
export const getVapidPublicKey = call('getVapidPublicKey')
export const updateUser = call('updateUser')
export const getNotifications = call('getNotifications')
export const getNotifyOff = call('getNotifyOff')
export const setNotify = call('setNotify')
export const getFollowed = call('getFollowed')
export const setFollow = call('setFollow')
export const getDefaultListState = call('getDefaultListState')
export const addMedia = call('addMedia')
export const removeMedia = call('removeMedia')
export const getLists = call('getLists')
export const createList = call('createList')
export const renameList = call('renameList')
export const deleteList = call('deleteList')
export const addWatched = call('addWatched')
export const removeWatched = call('removeWatched')
export const getAllWatched = call('getAllWatched')
export const getWatchedById = call('getWatchedById')
export const updateWatched = call('updateWatched')
export const setEpisodes = call('setEpisodes')
export const setRating = call('setRating')
export const getContinueWatching = call('getContinueWatching')
