import { defineStore } from 'pinia'
import { useApi } from '~/composables/useApi'

interface User {
  id: number
  name: string
  email: string
  role: string
  roleId: number
  profilePicture?: string
  permissions?: string[]
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    token: null as string | null,
    permissions: [] as string[]
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
    hasPermission: (state) => (permission: string) => {
      if (state.user?.role === 'SUPER_ADMIN') return true
      return state.permissions.includes(permission)
    },
    hasAnyPermission: (state) => (...permissions: string[]) => {
      if (state.user?.role === 'SUPER_ADMIN') return true
      return permissions.some(p => state.permissions.includes(p))
    },
    hasAllPermissions: (state) => (...permissions: string[]) => {
      if (state.user?.role === 'SUPER_ADMIN') return true
      return permissions.every(p => state.permissions.includes(p))
    }
  },

  actions: {
    setAuth(data: { user: User; token: string; permissions?: string[] }) {
      this.user = data.user
      this.token = data.token
      this.permissions = data.permissions || []
      
      // Store in localStorage
      if (process.client) {
        localStorage.setItem('auth_token', data.token)
        localStorage.setItem('auth_user', JSON.stringify(data.user))
        localStorage.setItem('auth_permissions', JSON.stringify(this.permissions))
      }
    },

    async loadAuth() {
      if (!process.client) return
      
      const token = localStorage.getItem('auth_token')
      const userStr = localStorage.getItem('auth_user')
      const permissionsStr = localStorage.getItem('auth_permissions')
      
      if (token && userStr) {
        this.token = token
        this.user = JSON.parse(userStr)
        this.permissions = permissionsStr ? JSON.parse(permissionsStr) : []
        
        // Validate token
        try {
          const { $api } = useApi()
          const response = await $api.get('/api/users/me')
          this.user = response.data
        } catch (error) {
          this.clearAuth()
        }
      }
    },

    clearAuth() {
      this.user = null
      this.token = null
      this.permissions = []
      
      if (process.client) {
        localStorage.removeItem('auth_token')
        localStorage.removeItem('auth_user')
        localStorage.removeItem('auth_permissions')
      }
    },

    async login(credentials: { username: string; password: string }) {
      const { $api } = useApi()
      
      try {
        const response = await $api.post('/api/auth/login', credentials)
        
        if (response.data.success) {
          this.setAuth({
            user: response.data.data.user,
            token: response.data.data.token,
            permissions: response.data.data.permissions
          })
          
          return { success: true }
        }
        
        return { success: false, error: response.data.message }
      } catch (error: any) {
        return { 
          success: false, 
          error: error.response?.data?.message || 'Login failed' 
        }
      }
    },

    async logout() {
      this.clearAuth()
      await navigateTo('/login')
    }
  }
})