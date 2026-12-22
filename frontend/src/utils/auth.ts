import type { AuthenticationResponseJSON, PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON, RegistrationResponseJSON } from '@simplewebauthn/browser'
import { postJson } from './api'

type Result = { success: boolean; error?: string }

export const hasCredentials = async (): Promise<boolean> => (await (await fetch('/api/auth')).json()).registered

export const getRegistrationOptions = async (): Promise<PublicKeyCredentialCreationOptionsJSON> => (await postJson('/api/auth/register/options')).json()
export const verifyRegistration = async (response: RegistrationResponseJSON): Promise<Result> => (await postJson('/api/auth/register', response)).json()
export const getAuthenticationOptions = async (): Promise<PublicKeyCredentialRequestOptionsJSON> => (await postJson('/api/auth/login/options')).json()
export const verifyAuthentication = async (response: AuthenticationResponseJSON): Promise<Result> => (await postJson('/api/auth/login', response)).json()
export const logout = async () => {
    await postJson('/api/auth/logout')
}
export const getSignInPosters = async (): Promise<string[]> => {
    try {
        return await (await fetch('/api/auth/posters')).json()
    } catch {
        return []
    }
}
