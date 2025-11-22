<template>
  <div class="min-h-screen bg-gray-50 dark:bg-gray-900">
    <!-- Super Admin Sidebar -->
    <aside class="fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700">
      <!-- Logo Header -->
      <div class="flex items-center justify-center h-16 px-6 border-b border-gray-200 dark:border-gray-700 bg-red-600">
        <div class="flex items-center space-x-3">
          <Icon name="heroicons:shield-check" class="h-8 w-8 text-white" />
          <h2 class="text-lg font-semibold text-white">
            Super Admin
          </h2>
        </div>
      </div>

      <!-- Navigation Menu -->
      <nav class="p-4 space-y-1">
        <template v-for="section in menuSections" :key="section.title">
          <div v-if="section.title" class="mt-4 mb-2">
            <h3 class="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider px-3">
              {{ section.title }}
            </h3>
          </div>
          
          <div class="space-y-1">
            <NuxtLink
              v-for="item in section.items"
              :key="item.to"
              :to="item.to"
              :class="[
                'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                isActive(item.to)
                  ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              ]"
            >
              <Icon :name="item.icon" class="h-5 w-5 mr-3" />
              {{ item.label }}
              <Badge
                v-if="item.badge"
                variant="danger"
                size="xs"
                class="ml-auto"
              >
                {{ item.badge }}
              </Badge>
            </NuxtLink>
          </div>
        </template>
      </nav>

      <!-- System Info -->
      <div class="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 dark:border-gray-700">
        <div class="text-xs text-gray-500 dark:text-gray-400 space-y-1">
          <p>System Version: 2.0.0</p>
          <p>Last Updated: {{ new Date().toLocaleDateString() }}</p>
        </div>
      </div>
    </aside>

    <!-- Main Content Area -->
    <div class="pl-64">
      <!-- Top Header -->
      <header class="sticky top-0 z-20 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div class="px-6 h-16 flex items-center justify-between">
          <!-- Page Title -->
          <h1 class="text-lg font-semibold text-gray-900 dark:text-white">
            {{ currentPageTitle }}
          </h1>

          <!-- Header Actions -->
          <div class="flex items-center space-x-4">
            <!-- System Status -->
            <div class="flex items-center space-x-2 text-sm">
              <div class="flex items-center">
                <div class="h-2 w-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
                <span class="text-gray-600 dark:text-gray-400">All Systems Operational</span>
              </div>
            </div>

            <!-- User Info -->
            <div class="flex items-center space-x-3">
              <span class="text-sm text-gray-600 dark:text-gray-400">
                {{ superAdmin?.email }}
              </span>
              <Button variant="ghost" size="sm" @click="handleLogout">
                <Icon name="heroicons:arrow-right-on-rectangle" class="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <!-- Page Content -->
      <main>
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useLogout } from '~/composables/useLogout'
import { useRoleBasedMenu } from '~/composables/useRoleBasedMenu'
import { useAppStore } from '~/stores/useApp'

const route = useRoute()
const { logout } = useLogout()
const { menuSections } = useRoleBasedMenu()
const app = useAppStore()

// Super admin user data
const superAdmin = ref<any>(null)

// Check if route is active
const isActive = (path: string) => {
  return route.path === path || route.path.startsWith(path + '/')
}

// Get current page title
const currentPageTitle = computed(() => {
  for (const section of menuSections.value) {
    for (const item of section.items) {
      if (isActive(item.to)) {
        return item.label
      }
    }
  }
  return 'Super Admin'
})

// Handle logout
const handleLogout = async () => {
  await logout({
    reason: 'user',
    redirectTo: '/logout'
  })
}

// Load super admin data
onMounted(() => {
  const userStr = localStorage.getItem('user-profile')
  if (userStr) {
    try {
      superAdmin.value = JSON.parse(userStr)
      // Set profile in app store for menu to work
      if (!app.profile) {
        app.setProfile(superAdmin.value)
        console.log('Profile set in super-admin layout:', superAdmin.value)
      }
    } catch (e) {
      console.error('Failed to parse user profile')
    }
  }
  
  // Debug: Check current state
  console.log('Super admin layout mounted:', {
    hasProfile: !!app.profile,
    userRole: app.profile?.role,
    menuSectionsCount: menuSections.value.length
  })
})
</script>

<style scoped>
/* Custom styles for super admin layout */
aside {
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.05);
}
</style>