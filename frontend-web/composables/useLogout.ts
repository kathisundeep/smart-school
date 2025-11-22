import { useAppStore } from '~/stores/useApp'
import axios from 'axios'

export const useLogout = () => {
  const app = useAppStore()
  const config = useRuntimeConfig()
  const router = useRouter()

  const logout = async (options?: {
    reason?: 'user' | 'timeout' | 'error'
    skipApi?: boolean
    redirectTo?: string
  }) => {
    const { reason = 'user', skipApi = false, redirectTo = '/logout' } = options || {}

    try {
      // Call logout API if not skipping
      if (!skipApi) {
        const token = app.token || (process.client ? localStorage.getItem('auth-token') : null)
        if (token) {
          try {
            await axios.post(
              `${config.public.apiBase}/auth/logout`,
              {},
              {
                headers: { Authorization: `Bearer ${token}` }
              }
            )
          } catch (error) {
            console.error('Logout API error:', error)
            // Continue with local logout even if API fails
          }
        }
      }

      // Clear app store
      app.logout()

      // Clear all stored data
      if (process.client) {
        localStorage.removeItem('auth-token')
        localStorage.removeItem('refresh-token')
        localStorage.removeItem('tenant-code')
        sessionStorage.clear()

        // Store logout reason for display on logout page
        sessionStorage.setItem('logout-reason', reason)
      }

      // Clear any active timeouts
      window.dispatchEvent(new CustomEvent('clear-session-timeout'))

      // Determine correct redirect based on user type
      let finalRedirect = redirectTo
      
      // If redirecting to logout page, determine the correct login page
      if (redirectTo === '/logout') {
        const tenantCode = process.client ? localStorage.getItem('tenant-code') : null
        const userProfile = process.client ? localStorage.getItem('user-profile') : null
        let userRole = ''
        
        try {
          if (userProfile) {
            const profile = JSON.parse(userProfile)
            userRole = profile.role?.toLowerCase() || ''
          }
        } catch (e) {
          console.error('Failed to parse user profile')
        }
        
        if (tenantCode === 'SUPERADMIN' || userRole === 'superadmin') {
          finalRedirect = '/logout?redirect=' + encodeURIComponent('/super-admin/login')
        } else if (tenantCode) {
          finalRedirect = '/logout?redirect=' + encodeURIComponent(`/login/${tenantCode}`)
        }
      }
      
      // Redirect
      await router.push(finalRedirect)
    } catch (error) {
      console.error('Logout error:', error)
      // Force redirect even on error
      await router.push(redirectTo)
    }
  }

  return {
    logout
  }
}