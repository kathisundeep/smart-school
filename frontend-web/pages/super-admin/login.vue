<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-900 to-secondary-900 px-4 sm:px-6 lg:px-8">
    <div class="max-w-md w-full space-y-8">
      <div class="bg-white dark:bg-secondary-800 rounded-2xl shadow-2xl p-8">
        <div class="text-center">
          <div class="mx-auto h-20 w-20 bg-gradient-to-br from-primary-500 to-primary-700 rounded-2xl flex items-center justify-center mb-4">
            <Icon name="heroicons:shield-check" class="h-12 w-12 text-white" />
          </div>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
            Super Admin Portal
          </h2>
          <p class="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Secure access for system administrators
          </p>
        </div>
        
        <form class="mt-8 space-y-6" method="post" @submit.prevent="handleLogin">
          <div v-if="error" class="bg-red-50 dark:bg-red-900/20 border border-red-400 dark:border-red-600 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
            {{ error }}
          </div>
          
          <div class="space-y-4">
            <div>
              <label for="username" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Username
              </label>
              <div class="relative">
                <Icon name="heroicons:user" class="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  id="username"
                  v-model="form.username"
                  type="text"
                  autocomplete="username"
                  required
                  placeholder="Enter your username"
                  class="appearance-none block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent sm:text-sm dark:bg-secondary-700"
                />
              </div>
            </div>
            
            <div>
              <label for="password" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Password
              </label>
              <div class="relative">
                <Icon name="heroicons:lock-closed" class="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  id="password"
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  autocomplete="current-password"
                  required
                  placeholder="Enter your password"
                  class="appearance-none block w-full pl-10 pr-10 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent sm:text-sm dark:bg-secondary-700"
                />
                <button
                  type="button"
                  @click="showPassword = !showPassword"
                  class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 focus:outline-none"
                >
                  <Icon 
                    :name="showPassword ? 'heroicons:eye-slash' : 'heroicons:eye'" 
                    class="h-5 w-5"
                  />
                </button>
              </div>
            </div>
          </div>

          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <input
                id="remember-me"
                v-model="form.rememberMe"
                type="checkbox"
                class="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label for="remember-me" class="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                Remember me
              </label>
            </div>

            <div class="text-sm">
              <a href="#" class="font-medium text-primary-600 hover:text-primary-500">
                Forgot password?
              </a>
            </div>
          </div>

          <div>
            <button
              type="submit"
              :disabled="loading"
              class="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            >
              <span v-if="loading" class="absolute left-0 inset-y-0 flex items-center pl-3">
                <Icon name="heroicons:arrow-path" class="animate-spin h-5 w-5 text-white" />
              </span>
              {{ loading ? 'Authenticating...' : 'Sign in' }}
            </button>
          </div>
          
          <!-- Security Notice -->
          <div class="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg">
            <div class="flex items-start">
              <Icon name="heroicons:shield-exclamation" class="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
              <p class="ml-2 text-xs text-yellow-800 dark:text-yellow-300">
                This is a secure area. All login attempts are monitored and logged for security purposes.
              </p>
            </div>
          </div>
        </form>
      </div>
      
      <p class="text-center text-sm text-gray-300">
        © {{ new Date().getFullYear() }} Smart School Management System
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useAppStore } from '~/stores/useApp'
import axios from 'axios'

// Use auth layout for login page
definePageMeta({
  layout: 'auth'
})

const app = useAppStore()
const config = useRuntimeConfig()

const form = reactive({
  username: '',
  password: '',
  rememberMe: false
})

const loading = ref(false)
const error = ref('')
const showPassword = ref(false)

const handleLogin = async (event?: Event) => {
  // Prevent default form submission
  if (event) {
    event.preventDefault()
  }
  
  error.value = ''
  loading.value = true
  
  try {
    const response = await axios.post(`${config.public.apiBase}/auth/superadmin/login`, {
      username: form.username,
      password: form.password
    })
    
    // Store token and user data
    localStorage.setItem('auth-token', response.data.token)
    localStorage.setItem('refresh-token', response.data.refreshToken)
    localStorage.setItem('tenant-code', 'SUPERADMIN')
    localStorage.setItem('user-profile', JSON.stringify(response.data.user))
    
    app.setToken(response.data.token)
    app.setProfile(response.data.user)
    
    // Navigate to super admin dashboard
    await navigateTo('/super-admin/dashboard')
  } catch (err: any) {
    error.value = err.response?.data?.message || err.message || 'Invalid credentials'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  // Check if already logged in
  const token = localStorage.getItem('auth-token')
  const tenantCode = localStorage.getItem('tenant-code')
  
  if (token && tenantCode === 'SUPERADMIN') {
    navigateTo('/super-admin/dashboard')
  }
})
</script>