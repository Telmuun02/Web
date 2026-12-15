import * as SecureStore from 'expo-secure-store'

export const BASE = (process.env.EXPO_PUBLIC_API_URL || 'https://sukh-hub.b-telmuun0325.workers.dev') + '/api'

export const getToken = () => SecureStore.getItemAsync('token')
export const setToken = (token) => (token ? SecureStore.setItemAsync('token', token) : SecureStore.deleteItemAsync('token'))

async function request(method, path, body) {
  const token = await getToken()
  let res
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new Error('Сервертэй холбогдож чадсангүй')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const error = new Error(data?.error || 'Сервертэй холбогдож чадсангүй')
    error.status = res.status
    throw error
  }
  return data
}

export default {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path, body) => request('DELETE', path, body),
}
