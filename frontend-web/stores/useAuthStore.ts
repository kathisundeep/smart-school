import { defineStore } from 'pinia'
import { useApi } from '~/composables/useApi'
import { useRouter } from 'vue-router'

interface User {
  id: number
  email: string
  username?: string
  name: string
  role: string
  roleId: number
  permissions?: string[]
  profilePicture?: string
  phone?: string
  studentId?: number
  teacherId?: number
  classId?: number
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null as User | null,
    token: null as string | null,
    loading: false,
    initialized: false
  }),

  getters: {
    isAuthenticated: (state) => !!state.token && !!state.user,
    
    isAdmin: (state) => {
      return state.user?.role === 'SUPER_ADMIN' || state.user?.role === 'ADMIN'
    },
    
    isPrincipal: (state) => state.user?.role === 'PRINCIPAL',
    
    isTeacher: (state) => state.user?.role === 'TEACHER',
    
    isStudent: (state) => state.user?.role === 'STUDENT',
    
    isParent: (state) => state.user?.role === 'PARENT',
    
    isStaff: (state) => {
      const staffRoles = ['SUPER_ADMIN', 'ADMIN', 'PRINCIPAL', 'TEACHER', 'ACCOUNTANT', 'RECEPTIONIST', 'LIBRARIAN']
      return staffRoles.includes(state.user?.role || '')
    },
    
    hasPermission: (state) => {
      return (permission: string) => {
        if (!state.user) return false
        if (state.user.role === 'SUPER_ADMIN') return true
        return state.user.permissions?.includes(permission) || false
      }
    }
  },

  actions: {
    async init() {
      if (this.initialized) return
      
      const token = localStorage.getItem('token')
      if (token) {
        this.token = token
        await this.fetchUser()
      }
      
      this.initialized = true
    },
    
    async login(credentials: { username: string; password: string }) {
      this.loading = true
      try {
        const { $api } = useApi()
        const response = await $api.post('/api/auth/login', credentials)
        
        if (response.data.success) {
          this.token = response.data.data.token
          this.user = response.data.data.user
          
          // Store token
          localStorage.setItem('token', this.token)
          
          // Fetch permissions if not included
          if (!this.user.permissions) {
            await this.fetchPermissions()
          }
          
          return { success: true }
        }
        
        return { success: false, error: response.data.message }
      } catch (error: any) {
        return { 
          success: false, 
          error: error.response?.data?.message || 'Login failed' 
        }
      } finally {
        this.loading = false
      }
    },
    
    async fetchUser() {
      if (!this.token) return
      
      try {
        const { $api } = useApi()
        const response = await $api.get('/api/users/me')
        this.user = response.data
        
        // Fetch permissions
        await this.fetchPermissions()
      } catch (error) {
        this.logout()
      }
    },
    
    async fetchPermissions() {
      if (!this.user || !this.token) return
      
      try {
        const { $api } = useApi()
        const response = await $api.get('/api/users/me/permissions')
        if (this.user) {
          this.user.permissions = response.data.permissions || []
        }
      } catch (error) {
        console.error('Failed to fetch permissions:', error)
      }
    },
    
    async updateProfile(data: any) {
      if (!this.token) return
      
      try {
        const { $api } = useApi()
        const response = await $api.put('/api/users/me', data)
        if (this.user) {
          Object.assign(this.user, response.data)
        }
        return { success: true }
      } catch (error: any) {
        return { 
          success: false, 
          error: error.response?.data?.message || 'Update failed' 
        }
      }
    },
    
    logout() {
      this.user = null
      this.token = null
      localStorage.removeItem('token')
      
      const router = useRouter()
      router.push('/login')
    },
    
    hasRole(roles: string | string[]): boolean {
      if (!this.user) return false
      const roleList = Array.isArray(roles) ? roles : [roles]
      return roleList.includes(this.user.role)
    },
    
    canAccess(resource: string, action: string): boolean {
      if (!this.user) return false
      if (this.user.role === 'SUPER_ADMIN') return true
      
      const permission = `${resource}.${action}`
      return this.hasPermission(permission)
    }
  }
})