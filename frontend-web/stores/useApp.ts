// stores/useApp.ts
import { defineStore } from 'pinia'
import axios from 'axios'

export const useAppStore = defineStore('app', {
  state: () => ({
    token: null as string | null,
    branding: {
      logoBase64: '',       // Default empty logo
      logo: '',            // Logo URL
      name: 'Smart School', // Default school name
      theme: 'light'        // Default theme
    },
    language: 'en',
    profile: null as any
  }),
  actions: {
    setToken(token: string | null) {
      this.token = token
    },
    setProfile(profile: any) {
      this.profile = profile
      console.log('Profile set in store:', profile)
    },
    setBranding(branding: { logoBase64?: string; logo?: string; name?: string; theme?: string }) {
      this.branding = { ...this.branding, ...branding }
    },
    async loadBranding(schoolId: number) {
      try {
        const config = useRuntimeConfig()
        const response = await axios.get(`${config.public.apiBase}/schools/${schoolId}/branding`, {
          headers: {
            Authorization: `Bearer ${this.token}`
          }
        })
        if (response.data) {
          this.setBranding({
            logo: response.data.logo || response.data.logoBase64,
            logoBase64: response.data.logoBase64,
            name: response.data.name || 'Smart School'
          })
        }
      } catch (error) {
        console.error('Failed to load branding:', error)
      }
    },
    toggleTheme() {
      this.branding.theme = this.branding.theme === 'light' ? 'dark' : 'light'
    },
    setLanguage(lang: string) {
      this.language = lang
    },
    updateProfile(profile: { name?: string; email?: string }) {
      this.profile = { ...this.profile, ...profile }
    },
    logout() {
      this.token = null
      this.profile = null as any
      // Reset branding to defaults
      this.branding = {
        logoBase64: '',
        logo: '',
        name: 'Smart School',
        theme: 'light'
      }
      // Clear any stored auth data
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth-token')
        localStorage.removeItem('refresh-token')
        localStorage.removeItem('tenant-code')
        sessionStorage.clear()
      }
    }
  }
})
