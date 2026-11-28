export const API = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ||
  (import.meta.env.DEV ? 'http://localhost:3001/api' : '/api')

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit) {
  const response = await fetch(input, init)
  const auth = new Headers(init?.headers).get('Authorization')
  if ((response.status === 401 || response.status === 403) && auth && auth === 'Bearer ' + localStorage.getItem('token')) {
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    window.location.reload()
    throw new Error('Session expired')
  }
  return response
}

export function imageSource(url: string) {
  return url?.startsWith('/api/images/') ? API + url.slice(4) : url
}
