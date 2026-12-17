/**
 * useApi(path) — хуудас нээгдэхэд (мөн буцаж ирэх бүрд — useFocusEffect) GET хийнэ
 *   → { data, error, loading, reload, setData }; reload() — дахин татна (доош татаж шинэчлэх)
 * path null бол татахгүй
 */
import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import api from './api'

export default function useApi(path) {
  const [state, setState] = useState({ data: null, error: '', loading: true })

  const reload = useCallback(() => {
    if (!path) return
    setState((s) => ({ ...s, loading: true }))
    return api
      .get(path)
      .then((data) => setState({ data, error: '', loading: false }))
      .catch((err) => setState((s) => ({ ...s, error: err.message, loading: false })))
  }, [path])

  useFocusEffect(
    useCallback(() => {
      reload()
    }, [reload]),
  )

  const setData = (fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn }))
  return { ...state, reload, setData }
}
