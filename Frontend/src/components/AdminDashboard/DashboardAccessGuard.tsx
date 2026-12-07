import { useEffect, useState, type ReactNode } from 'react'
import { DashboardApiError, getDashboardSummary } from './dashboardApi'
import styles from './DashboardAccessGuard.module.css'

type DashboardAccessGuardProps = {
  token: string | null
  checkingSession: boolean
  children: ReactNode
}

type AccessStatus =
  'checking' | 'allowed' | 'unauthenticated' | 'forbidden' | 'error'

export function DashboardAccessGuard({
  token,
  checkingSession,
  children,
}: DashboardAccessGuardProps) {
  const [status, setStatus] = useState<AccessStatus>('checking')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true

    if (checkingSession) {
      setStatus('checking')
      return () => {
        active = false
      }
    }

    if (!token) {
      setStatus('unauthenticated')
      return () => {
        active = false
      }
    }

    setStatus('checking')

    getDashboardSummary(token)
      .then(() => {
        if (active) setStatus('allowed')
      })
      .catch((error: unknown) => {
        if (!active) return

        if (error instanceof DashboardApiError) {
          if (error.status === 401) {
            setStatus('unauthenticated')
            return
          }

          if (error.status === 403) {
            setStatus('forbidden')
            return
          }
        }

        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [token, checkingSession, retry])

  if (status === 'allowed') {
    return <>{children}</>
  }

  if (status === 'checking') {
    return (
      <main className={styles.page} aria-live="polite">
        <p>Checking dashboard access…</p>
      </main>
    )
  }

  if (status === 'unauthenticated') {
    return (
      <main className={styles.page}>
        <section className={styles.message}>
          <h1>Sign in required</h1>
          <p>You need to sign in before you can access the dashboard.</p>
          <a className={styles.button} href="/">
            Back to home
          </a>
        </section>
      </main>
    )
  }

  if (status === 'forbidden') {
    return (
      <main className={styles.page}>
        <section className={styles.message}>
          <h1>Access denied</h1>
          <p>
            Your account does not have permission to access the admin dashboard.
          </p>
          <a className={styles.button} href="/">
            Back to home
          </a>
        </section>
      </main>
    )
  }

  return (
    <main className={styles.page}>
      <section className={styles.message}>
        <h1>Unable to check access</h1>
        <p>We couldn't verify your dashboard permissions. Please try again.</p>
        <button
          className={styles.button}
          type="button"
          onClick={() => setRetry((value) => value + 1)}
        >
          Try again
        </button>
        <a className={styles.homeLink} href="/">
          Back to home
        </a>
      </section>
    </main>
  )
}
