<template>
  <div class="min-h-screen bg-secondary-50 dark:bg-secondary-900">
    <!-- Sidebar -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-secondary-800 border-r border-secondary-200 dark:border-secondary-700 transform transition-transform duration-300 ease-in-out',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full',
        'lg:translate-x-0'
      ]"
    >
      <!-- Logo Header -->
      <div class="flex items-center justify-between h-16 px-6 border-b border-secondary-200 dark:border-secondary-700">
        <div class="flex items-center space-x-3">
          <img 
            :src="branding?.logoBase64 || '/default-logo.png'" 
            class="h-8 w-8 rounded-lg shadow-sm" 
            alt="School Logo"
          />
          <h2 class="text-lg font-semibold text-secondary-900 dark:text-white">
            {{ branding?.name || 'Smart School' }}
          </h2>
        </div>
        <button
          @click="sidebarOpen = false"
          class="lg:hidden p-1.5 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
        >
          <XMarkIcon class="h-5 w-5 text-secondary-600 dark:text-secondary-400" />
        </button>
      </div>

      <!-- Navigation Menu -->
      <nav class="p-4 space-y-1 overflow-y-auto max-h-[calc(100vh-4rem)]">
        <template v-for="section in menuSections" :key="section.title">
          <div v-if="section.title" class="mt-4 mb-2">
            <h3 class="text-xs font-semibold text-secondary-500 dark:text-secondary-400 uppercase tracking-wider px-3">
              {{ section.title }}
            </h3>
          </div>
          
          <div class="space-y-1">
            <template v-for="item in section.items" :key="item.to">
              <!-- Parent Menu Item -->
              <div v-if="item.children">
                <button
                  @click="toggleSubmenu(item.to)"
                  :class="[
                    'w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                    isActiveParent(item) 
                      ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300' 
                      : 'text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-700'
                  ]"
                >
                  <div class="flex items-center">
                    <Icon :name="item.icon" class="h-5 w-5 mr-3" />
                    {{ item.label }}
                  </div>
                  <ChevronDownIcon 
                    :class="[
                      'h-4 w-4 transition-transform',
                      expandedMenus.includes(item.to) ? 'rotate-180' : ''
                    ]" 
                  />
                </button>
                
                <!-- Submenu Items -->
                <div
                  v-show="expandedMenus.includes(item.to)"
                  class="mt-1 ml-8 space-y-1"
                >
                  <NuxtLink
                    v-for="child in item.children"
                    :key="child.to"
                    :to="child.to"
                    :class="[
                      'block px-3 py-2 text-sm rounded-lg transition-colors',
                      isActive(child.to)
                        ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 font-medium'
                        : 'text-secondary-600 dark:text-secondary-400 hover:bg-secondary-100 dark:hover:bg-secondary-700'
                    ]"
                  >
                    {{ child.label }}
                  </NuxtLink>
                </div>
              </div>

              <!-- Single Menu Item -->
              <NuxtLink
                v-else
                :to="item.to"
                :class="[
                  'flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                  isActive(item.to)
                    ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300'
                    : 'text-secondary-700 dark:text-secondary-300 hover:bg-secondary-100 dark:hover:bg-secondary-700'
                ]"
              >
                <Icon :name="item.icon" class="h-5 w-5 mr-3" />
                {{ item.label }}
                <Badge
                  v-if="item.badge"
                  :variant="item.badgeVariant || 'primary'"
                  size="xs"
                  class="ml-auto"
                >
                  {{ item.badge }}
                </Badge>
              </NuxtLink>
            </template>
          </div>
        </template>
      </nav>
    </aside>

    <!-- Mobile Sidebar Backdrop -->
    <div
      v-if="sidebarOpen"
      @click="sidebarOpen = false"
      class="fixed inset-0 z-30 bg-black bg-opacity-50 lg:hidden"
    />

    <!-- Main Content Area -->
    <div class="lg:pl-64">
      <!-- Top Header -->
      <header class="sticky top-0 z-20 bg-white dark:bg-secondary-800 border-b border-secondary-200 dark:border-secondary-700">
        <div class="px-4 sm:px-6 h-16 flex items-center justify-between">
          <!-- Mobile Menu Button -->
          <button
            @click="sidebarOpen = true"
            class="lg:hidden p-2 rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700 transition-colors"
          >
            <Bars3Icon class="h-6 w-6 text-secondary-600 dark:text-secondary-400" />
          </button>

          <!-- Breadcrumb or Page Title -->
          <div class="hidden lg:block">
            <h1 class="text-lg font-semibold text-secondary-900 dark:text-white">
              {{ currentPageTitle }}
            </h1>
          </div>

          <!-- Header Actions -->
          <div class="flex items-center space-x-4">
            <!-- Search -->
            <div class="hidden sm:block">
              <div class="relative">
                <MagnifyingGlassIcon class="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-secondary-400" />
                <input
                  type="search"
                  placeholder="Search..."
                  class="form-input pl-10 pr-4 py-2 w-64 text-sm border-secondary-300 rounded-lg focus:ring-primary-500 focus:border-primary-500 dark:bg-secondary-700 dark:border-secondary-600 dark:text-white"
                />
              </div>
            </div>

            <!-- Notifications -->
            <button class="relative p-2 text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white transition-colors rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700">
              <BellIcon class="h-6 w-6" />
              <span v-if="unreadNotifications > 0" class="absolute -top-1 -right-1 bg-danger-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                {{ unreadNotifications }}
              </span>
            </button>

            <!-- Dark Mode Toggle -->
            <button 
              class="p-2 text-secondary-600 dark:text-secondary-400 hover:text-secondary-900 dark:hover:text-white transition-colors rounded-lg hover:bg-secondary-100 dark:hover:bg-secondary-700"
              @click="toggleDarkMode"
            >
              <SunIcon v-if="$colorMode.value === 'dark'" class="h-6 w-6" />
              <MoonIcon v-else class="h-6 w-6" />
            </button>

            <!-- User Menu Component -->
            <UserMenu />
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
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAppStore } from '~/stores/useApp'
import { useRoleBasedMenu } from '~/composables/useRoleBasedMenu'
import {
  Bars3Icon,
  XMarkIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
  SunIcon,
  MoonIcon,
  BellIcon
} from '@heroicons/vue/24/outline'

const route = useRoute()
const app = useAppStore()
const { $colorMode } = useNuxtApp()
const { menuSections, getMenuItemByRoute } = useRoleBasedMenu()

// State
const sidebarOpen = ref(false)
const expandedMenus = ref<string[]>([])
const unreadNotifications = ref(3)

// Get user from app store
const user = computed(() => app.profile || {
  name: 'Guest User',
  email: 'guest@example.com',
  role: 'GUEST'
})

// Branding
const branding = computed(() => app.branding || {
  logoBase64: '/default-logo.png',
  name: 'Smart School'
})

// Menu sections are now dynamically loaded based on user role
// The menuSections ref is provided by useRoleBasedMenu composable

// Methods
const toggleSubmenu = (parentTo: string) => {
  const index = expandedMenus.value.indexOf(parentTo)
  if (index > -1) {
    expandedMenus.value.splice(index, 1)
  } else {
    expandedMenus.value.push(parentTo)
  }
}

const isActive = (path: string) => {
  return route.path === path
}

const isActiveParent = (item: any) => {
  if (!item.children) return false
  return item.children.some((child: any) => route.path === child.to)
}

const currentPageTitle = computed(() => {
  const menuItem = getMenuItemByRoute(route.path)
  return menuItem?.label || 'Dashboard'
})

const toggleDarkMode = () => {
  $colorMode.preference = $colorMode.value === 'dark' ? 'light' : 'dark'
}

// Click outside directive
const vClickOutside = {
  beforeMount(el: any, binding: any) {
    el.clickOutsideEvent = (event: Event) => {
      if (!(el === event.target || el.contains(event.target))) {
        binding.value()
      }
    }
    document.addEventListener('click', el.clickOutsideEvent)
  },
  unmounted(el: any) {
    document.removeEventListener('click', el.clickOutsideEvent)
  }
}

// Auto-expand active menu on mount
onMounted(() => {
  // Find and expand parent menu if child is active
  for (const section of menuSections.value) {
    for (const item of section.items) {
      if (item.children && isActiveParent(item)) {
        expandedMenus.value.push(item.to)
      }
    }
  }
})
</script>

<style scoped>
/* Custom scrollbar for sidebar */
nav::-webkit-scrollbar {
  width: 4px;
}

nav::-webkit-scrollbar-track {
  @apply bg-transparent;
}

nav::-webkit-scrollbar-thumb {
  @apply bg-secondary-300 dark:bg-secondary-600 rounded-full;
}

nav::-webkit-scrollbar-thumb:hover {
  @apply bg-secondary-400 dark:bg-secondary-500;
}
</style>