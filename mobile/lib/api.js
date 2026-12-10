/**
 * Backend-тэй ярих fetch — вэбийн src/api/client.js-тэй ижил: api.get('/resident/home') → өгөгдөл.
 * Утсанд cookie биш token: SecureStore-д хадгалаад Authorization: Bearer <token> толгойгоор илгээнэ (backend middleware/auth.js).
 * Хаяг: EXPO_PUBLIC_API_URL (.env, жишээ нь компьютерийн http://192.168.x.x:3000), байхгүй бол Cloudflare дээрх сервер.
 * Алдаа гарвал backend-ийн { error } мессежтэй Error шиднэ (err.message, err.status)
 *
 * BASE — API-ийн хаяг (видео гэх мэт fetch-гүй хүсэлтэд)
 * getToken() / setToken(token) - token унших / хадгалах (null бол устгана — гарах)
 * request(method, path, body) - (дотоод) нэг хүсэлт
 */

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
