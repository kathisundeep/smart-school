export default defineNuxtPlugin((nuxtApp) => {
  // Dynamically import shared modules to avoid SSR issues
  if (process.client) {
    import('@shared/api').then(({ apiClient }) => {
      import('@shared/utils').then(({ storage, STORAGE_KEYS }) => {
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
              // Navigate to login
              await navigateTo('/login')
            }
          }
        )

        // Provide API client
        nuxtApp.provide('api', apiClient)
      })
    })
  }
})