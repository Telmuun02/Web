import { createContext, useContext, useEffect, useState } from 'react'
import api, { setToken } from './api'
import { unregisterPush, usePush } from './push'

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

  usePush(user)

  async function logout() {
    await unregisterPush()
    await setToken(null)
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, setUser, login, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
