/**
 * useApi(path, live) — хуудас нээгдэхэд (мөн буцаж ирэх бүрд — useFocusEffect) GET хийнэ
 *   → { data, error, loading, reload, setData }; reload() — дахин татна (доош татаж шинэчлэх)
 * path null бол татахгүй
 * live — хүснэгтийн нэрс (вэбийн useApi-ийн live шиг): тэдгээр нь DB-д өөрчлөгдөхөд WebSocket-оор (lib/realtime) чимээгүй дахин татна —
 *   loading асахгүй тул "доош татах" эргэлдэгч гарахгүй. Жишээ: useApi('/resident/pay', ['invoices', 'payments'])
 */
import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import api from './api'
import { useTableChange } from './realtime'

export default function useApi(path, live) {
  const [state, setState] = useState({ data: null, error: '', loading: true })

  const load = useCallback((quiet) => {
    if (!path) return
    if (!quiet) setState((s) => ({ ...s, loading: true }))
    return api
      .get(path)
      .then((data) => setState({ data, error: '', loading: false }))
      .catch((err) => setState((s) => ({ ...s, error: err.message, loading: false })))
  }, [path])

  const reload = useCallback(() => load(false), [load])

  useFocusEffect(
    useCallback(() => {
      reload()
    }, [reload]),
  )

  useTableChange(path ? live : null, () => load(true))

  const setData = (fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn }))
  return { ...state, reload, setData }
}
