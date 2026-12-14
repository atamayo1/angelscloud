import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  ThemeContext,
  type ResolvedTheme,
  type ThemePref,
} from './ThemeContext'

const STORAGE_KEY = 'ac-theme-pref'

function systemTheme(): ResolvedTheme {
  return window.matchMedia?.('(prefers-color-scheme: light)').matches
    ? 'light'
    : 'dark'
}

function initialPref(): ThemePref {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored === 'light' || stored === 'dark' || stored === 'system'
    ? stored
    : 'system'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>(initialPref)
  const [systemResolved, setSystemResolved] =
    useState<ResolvedTheme>(systemTheme)

  const resolved: ResolvedTheme = pref === 'system' ? systemResolved : pref

  useEffect(() => {
    document.documentElement.dataset.theme = resolved
    document.documentElement.style.colorScheme = resolved
  }, [resolved])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const onChange = () =>
      setSystemResolved(mq.matches ? 'light' : 'dark')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const setPref = useCallback((next: ThemePref) => {
    localStorage.setItem(STORAGE_KEY, next)
    setPrefState(next)
  }, [])

  const toggle = useCallback(() => {
    setPref(resolved === 'dark' ? 'light' : 'dark')
  }, [resolved, setPref])

  const value = useMemo(
    () => ({ pref, resolved, setPref, toggle }),
    [pref, resolved, setPref, toggle],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
