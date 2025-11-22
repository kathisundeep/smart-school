<template>
  <div class="relative">
    <!-- User Menu Button -->
    <button
      @click.stop="isOpen = !isOpen"
      class="flex items-center space-x-3 p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
    >
      <div class="text-right hidden sm:block">
        <p class="text-sm font-medium text-secondary-900 dark:text-white">{{ user?.name || 'User' }}</p>
        <p class="text-xs text-secondary-500 dark:text-secondary-400">{{ user?.role || 'Role' }}</p>
      </div>
      <img
        :src="user?.profilePicture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}`"
        :alt="user?.name"
        class="h-8 w-8 rounded-full object-cover ring-2 ring-white dark:ring-secondary-700"
      />
      <Icon 
        name="heroicons:chevron-down" 
        :class="['h-4 w-4 text-secondary-500 transition-transform', isOpen && 'rotate-180']"
      />
    </button>

    <!-- Dropdown Menu -->
    <transition
      enter-active-class="transition ease-out duration-100"
      enter-from-class="transform opacity-0 scale-95"
      enter-to-class="transform opacity-100 scale-100"
      leave-active-class="transition ease-in duration-75"
      leave-from-class="transform opacity-100 scale-100"
      leave-to-class="transform opacity-0 scale-95"
    >
      <div
        v-if="isOpen"
        v-click-outside="closeMenu"
        class="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-secondary-800 shadow-soft ring-1 ring-black ring-opacity-5 divide-y divide-secondary-100 dark:divide-secondary-700 z-50"
      >
        <!-- User Info -->
        <div class="px-4 py-3">
          <p class="text-sm font-medium text-secondary-900 dark:text-white">{{ user?.name }}</p>
          <p class="text-xs text-secondary-500 dark:text-secondary-400">{{ user?.email }}</p>
          <div v-if="tenant" class="mt-2 flex items-center space-x-1">
            <Icon name="heroicons:building-office" class="h-3 w-3 text-secondary-400" />
            <span class="text-xs text-secondary-600 dark:text-secondary-400">{{ tenant.name }}</span>
          </div>
        </div>

        <!-- Menu Items -->
        <div class="py-1">
          <NuxtLink
            v-for="item in menuItems"
            :key="item.to"
            :to="item.to"
            @click="closeMenu"
            class="group flex items-center px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-100 dark:text-secondary-300 dark:hover:bg-secondary-700"
          >
            <Icon :name="item.icon" class="mr-3 h-4 w-4 text-secondary-400 group-hover:text-secondary-500" />
            {{ item.label }}
          </NuxtLink>
        </div>

        <!-- Session Info -->
        <div class="px-4 py-2">
          <p class="text-xs text-secondary-500 dark:text-secondary-400">
            Session expires in {{ sessionTimeLeft }}
          </p>
        </div>

        <!-- Logout -->
        <div class="py-1">
          <button
            @click="handleLogout"
            :disabled="loggingOut"
            class="group flex w-full items-center px-4 py-2 text-sm text-danger-600 hover:bg-danger-50 dark:text-danger-400 dark:hover:bg-danger-900/20 disabled:opacity-50"
          >
            <Icon 
              :name="loggingOut ? 'heroicons:arrow-path' : 'heroicons:arrow-right-on-rectangle'" 
              :class="['mr-3 h-4 w-4', loggingOut && 'animate-spin']"
            />
            {{ loggingOut ? 'Logging out...' : 'Logout' }}
          </button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useAppStore } from '~/stores/useApp'
import axios from 'axios'

const app = useAppStore()
const config = useRuntimeConfig()
const isOpen = ref(false)
const loggingOut = ref(false)
const sessionExpiresAt = ref<Date | null>(null)

const user = computed(() => app.profile)
const tenant = computed(() => app.branding)

// Calculate session time left
const sessionTimeLeft = ref('--:--')
let sessionTimer: NodeJS.Timeout

const updateSessionTime = () => {
  if (!sessionExpiresAt.value) {
    sessionTimeLeft.value = '--:--'
    return
  }

  const now = new Date()
  const diff = sessionExpiresAt.value.getTime() - now.getTime()
  
  if (diff <= 0) {
    sessionTimeLeft.value = 'Expired'
    handleSessionExpired()
    return
  }

  const minutes = Math.floor(diff / 60000)
  const seconds = Math.floor((diff % 60000) / 1000)
  sessionTimeLeft.value = `${minutes}:${seconds.toString().padStart(2, '0')}`
}

const menuItems = computed(() => {
  const role = user.value?.role?.toLowerCase()
  const baseItems = [
    { icon: 'heroicons:user-circle', label: 'My Profile', to: '/profile' },
    { icon: 'heroicons:cog-6-tooth', label: 'Settings', to: '/settings' }
  ]

  // Add role-specific items
  switch (role) {
    case 'student':
      return [
        ...baseItems,
        { icon: 'heroicons:academic-cap', label: 'My Grades', to: '/student/grades' },
        { icon: 'heroicons:calendar', label: 'My Schedule', to: '/student/schedule' }
      ]
    case 'teacher':
      return [
        ...baseItems,
        { icon: 'heroicons:user-group', label: 'My Classes', to: '/teacher/classes' },
        { icon: 'heroicons:clipboard', label: 'Gradebook', to: '/teacher/gradebook' }
      ]
    case 'parent':
      return [
        ...baseItems,
        { icon: 'heroicons:users', label: 'My Children', to: '/parent/children' },
        { icon: 'heroicons:document-text', label: 'Reports', to: '/parent/reports' }
      ]
    default:
      return baseItems
  }
})

const closeMenu = () => {
  isOpen.value = false
}

const handleSessionExpired = async () => {
  // Try to refresh token
  try {
    const refreshToken = localStorage.getItem('refresh-token')
    if (refreshToken) {
      const response = await axios.post(`${config.public.apiBase}/auth/refresh`, {
        refreshToken
      })
      
      app.setToken(response.data.token)
      localStorage.setItem('auth-token', response.data.token)
      
      // Reset session timer
      sessionExpiresAt.value = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
    } else {
      // No refresh token, force logout
      await handleLogout()
    }
  } catch (error) {
    console.error('Failed to refresh session:', error)
    await handleLogout()
  }
}

const handleLogout = async () => {
  if (loggingOut.value) return
  
  loggingOut.value = true
  closeMenu()

  // Get tenant code before clearing data
  const tenantCode = localStorage.getItem('tenant-code')
  const userRole = user.value?.role?.toLowerCase()

  try {
    // Call logout API
    const token = app.token || localStorage.getItem('auth-token')
    if (token) {
      await axios.post(
        `${config.public.apiBase}/auth/logout`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      )
    }
  } catch (error) {
    console.error('Logout API error:', error)
    // Continue with local logout even if API fails
  }

  // Clear local data
  app.logout()
  
  // Clear all stored data
  if (typeof window !== 'undefined') {
    localStorage.removeItem('auth-token')
    localStorage.removeItem('refresh-token')
    localStorage.removeItem('tenant-code')
    sessionStorage.clear()
  }

  // Redirect based on tenant and role
  let loginPath = '/login'
  
  if (tenantCode && tenantCode !== 'SUPERADMIN') {
    // Tenant-specific login
    loginPath = `/login/${tenantCode}`
  } else if (userRole === 'superadmin') {
    // Super admin login
    loginPath = '/super-admin/login'
  }

  // Navigate to logout page first, then it will redirect to appropriate login
  await navigateTo(`/logout?redirect=${encodeURIComponent(loginPath)}`)
}

// Click outside directive
const vClickOutside = {
  mounted(el: any, binding: any) {
    el.clickOutsideEvent = (event: MouseEvent) => {
      // Check if the click is outside the dropdown AND the trigger button
      const button = el.parentElement?.querySelector('button')
      if (!(el === event.target || el.contains(event.target)) && 
          !(button === event.target || button?.contains(event.target as Node))) {
        binding.value()
      }
    }
    // Use a small delay to prevent immediate closure
    setTimeout(() => {
      document.addEventListener('click', el.clickOutsideEvent)
    }, 0)
  },
  unmounted(el: any) {
    document.removeEventListener('click', el.clickOutsideEvent)
  }
}

onMounted(() => {
  // Set session expiration (7 days from now or from token)
  sessionExpiresAt.value = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  
  // Update session time every second
  updateSessionTime()
  sessionTimer = setInterval(updateSessionTime, 1000)
})

onUnmounted(() => {
  if (sessionTimer) {
    clearInterval(sessionTimer)
  }
})
</script>