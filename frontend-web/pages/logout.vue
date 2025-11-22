<template>
  <div class="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-100 dark:from-secondary-900 dark:to-secondary-800 flex items-center justify-center px-4">
    <div class="max-w-md w-full text-center">
      <div class="bg-white dark:bg-secondary-800 rounded-2xl shadow-soft p-8">
        <!-- Icon -->
        <div class="inline-flex items-center justify-center h-16 w-16 bg-green-100 dark:bg-green-900/20 rounded-full mb-6">
          <Icon name="heroicons:check-circle" class="h-10 w-10 text-green-600 dark:text-green-400" />
        </div>

        <!-- Message -->
        <h2 class="text-2xl font-bold text-secondary-900 dark:text-white mb-2">
          {{ title }}
        </h2>
        <p class="text-secondary-600 dark:text-secondary-400 mb-8">
          {{ message }}
        </p>

        <!-- Actions -->
        <div class="space-y-3">
          <Button
            @click="handleLoginRedirect"
            variant="primary"
            class="w-full"
          >
            <Icon name="heroicons:arrow-right-on-rectangle" class="mr-2 h-4 w-4" />
            Login Again
          </Button>
          
          <Button
            @click="navigateTo('/')"
            variant="ghost"
            class="w-full"
          >
            Go to Homepage
          </Button>
        </div>

        <!-- Security Note -->
        <div class="mt-8 p-4 bg-secondary-50 dark:bg-secondary-900 rounded-lg">
          <p class="text-xs text-secondary-600 dark:text-secondary-400">
            <Icon name="heroicons:shield-check" class="inline h-3 w-3 mr-1" />
            For your security, we recommend closing this browser window if you're using a shared computer.
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useAppStore } from '~/stores/useApp'
import { useRoute } from 'vue-router'

// Use auth layout for logout page
definePageMeta({
  layout: 'auth'
})

const app = useAppStore()
const route = useRoute()

// Dynamic content based on logout reason
const title = ref("You've been logged out")
const message = ref("Thank you for using Smart School Management System. You have been successfully logged out.")
const loginRedirectPath = ref('/login')

// Get logout reason and redirect path
const getLogoutReason = () => {
  if (process.client) {
    const reason = sessionStorage.getItem('logout-reason')
    sessionStorage.removeItem('logout-reason')
    
    // Get redirect path from query params
    const redirect = route.query.redirect as string
    if (redirect) {
      loginRedirectPath.value = decodeURIComponent(redirect)
    }
    
    switch (reason) {
      case 'timeout':
        title.value = 'Session Expired'
        message.value = 'Your session has expired due to inactivity. Please log in again to continue.'
        break
      case 'error':
        title.value = 'Logged Out'
        message.value = 'You have been logged out due to an error. Please log in again.'
        break
      default:
        // Default message is already set
        break
    }
  }
}

// Handle login redirect
const handleLoginRedirect = () => {
  navigateTo(loginRedirectPath.value)
}

// Clear any remaining auth data on mount
onMounted(() => {
  getLogoutReason()
  
  // Clear store
  app.logout()
  
  // Clear storage
  if (typeof window !== 'undefined') {
    localStorage.removeItem('auth-token')
    localStorage.removeItem('refresh-token')
    localStorage.removeItem('tenant-code')
    sessionStorage.clear()
  }
})

// Prevent back navigation to authenticated pages
onBeforeRouteLeave((to, from) => {
  if (to.path !== '/login' && to.path !== '/') {
    return false
  }
})
</script>