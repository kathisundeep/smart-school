import { useAppStore } from '~/stores/useApp'

export default defineNuxtPlugin((nuxtApp) => {
  // Initialize auth state from localStorage on client side
  const app = useAppStore()
  
  // Check if user is logged in
  const token = localStorage.getItem('auth-token')
  const userStr = localStorage.getItem('user-profile')
  const tenantCode = localStorage.getItem('tenant-code')
  
  if (token && userStr) {
    try {
      const user = JSON.parse(userStr)
      app.setToken(token)
      app.setProfile(user) // Use the store action for proper reactivity
      
      console.log('Auth state restored:', { 
        user: user.role, 
        tenantCode,
        token: token ? 'present' : 'missing',
        profile: user
      })
      
      // Force reactivity update
      nextTick(() => {
        console.log('Profile after nextTick:', app.profile)
      })
    } catch (error) {
      console.error('Failed to restore auth state:', error)
      // Clear invalid data
      localStorage.removeItem('auth-token')
      localStorage.removeItem('user-profile')
      localStorage.removeItem('refresh-token')
      localStorage.removeItem('tenant-code')
    }
  } else {
    console.log('No auth state to restore', { 
      hasToken: !!token, 
      hasUserStr: !!userStr 
    })
  }
})