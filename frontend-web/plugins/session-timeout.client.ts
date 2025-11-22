import { useAppStore } from '~/stores/useApp'

export default defineNuxtPlugin(() => {
  let timeoutId: NodeJS.Timeout | null = null
  let warningTimeoutId: NodeJS.Timeout | null = null
  const TIMEOUT_DURATION = 30 * 60 * 1000 // 30 minutes
  const WARNING_DURATION = 5 * 60 * 1000 // 5 minutes before timeout

  const resetTimeout = () => {
    // Clear existing timeouts
    if (timeoutId) clearTimeout(timeoutId)
    if (warningTimeoutId) clearTimeout(warningTimeoutId)

    const app = useAppStore()
    
    // Only set timeout if user is authenticated
    if (!app.token) return

    // Set warning timeout
    warningTimeoutId = setTimeout(() => {
      // Emit event to show warning modal
      window.dispatchEvent(new CustomEvent('session-warning', {
        detail: {
          expiresAt: new Date(Date.now() + WARNING_DURATION)
        }
      }))
    }, TIMEOUT_DURATION - WARNING_DURATION)

    // Set session timeout
    timeoutId = setTimeout(async () => {
      // Clear auth and redirect
      app.logout()
      await navigateTo('/logout')
    }, TIMEOUT_DURATION)
  }

  // Reset timeout on user activity
  const events = ['mousedown', 'keydown', 'scroll', 'touchstart']
  
  events.forEach(event => {
    document.addEventListener(event, resetTimeout, { passive: true })
  })

  // Start timeout on plugin load
  resetTimeout()

  // Cleanup on unmount
  if (process.client) {
    window.addEventListener('beforeunload', () => {
      if (timeoutId) clearTimeout(timeoutId)
      if (warningTimeoutId) clearTimeout(warningTimeoutId)
    })
  }
})