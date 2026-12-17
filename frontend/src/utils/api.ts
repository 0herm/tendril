export async function request(path: string, init?: RequestInit): Promise<Response> {
    const res = await fetch(path, init)
    if (res.status === 401) {
        window.location.href = '/passkey/login'
        return new Promise(() => {})
    }
    return res
}

export const postJson = (path: string, body: unknown = []) =>
    request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
