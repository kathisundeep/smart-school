import { boot } from 'quasar/wrappers'
import { apiClient } from '@shared/api'
import { storage, STORAGE_KEYS } from '@shared/utils'

export default boot(async ({ app, router, store }) => {
  // Set up token handlers for API client
  apiClient.setTokenHandlers(
    // Token getter
    async () => {
      const token = await storage.getItem(STORAGE_KEYS.AUTH_TOKEN)
      return token
    },
    // Token setter
    async (token) => {
      if (token) {
        await storage.setItem(STORAGE_KEYS.AUTH_TOKEN, token)
      } else {
        await storage.removeItem(STORAGE_KEYS.AUTH_TOKEN)
        // Redirect to login
        router.push('/login')
      }
    }
  )

  // Make API client available globally
  app.config.globalProperties.$api = apiClient
})