/**
 * Нэвтэрсэн хэрэглэгч (вэбийн App.jsx-ийн user шиг) — апп эхлэхэд GET /api/auth/me
 * user: undefined — шалгаж байна, null — нэвтрээгүй, { ...role: 'admin' | 'user' } — нэвтэрсэн
 *
 * AuthProvider({ children }) - app/_layout.js-д бүх дэлгэцийг ороно
 * useAuth() → { user, setUser, login(token), logout() } — setUser: профайл засварласны дараа
 *   login(token) - token хадгалаад хэрэглэгчийг дахин татна; logout() - token устгана
 */

import { createContext, useContext, useEffect, useState } from 'react'
import api, { setToken } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    api.get('/auth/me').then(setUser).catch(() => setUser(null))
  }, [])

  async function login(token) {
    await setToken(token)
    setUser(await api.get('/auth/me'))
  }

  async function logout() {
    await setToken(null)
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, setUser, login, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
