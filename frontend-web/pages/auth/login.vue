<template>
  <div class="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-secondary-900 dark:via-secondary-800 dark:to-secondary-900 flex items-center justify-center p-4">
    <!-- Background Pattern -->
    <div class="absolute inset-0 opacity-30">
      <div class="absolute inset-0 bg-gradient-to-r from-primary-500/20 to-secondary-500/20" />
      <div class="absolute inset-0" style="background-image: radial-gradient(circle at 20% 80%, rgba(120, 119, 198, 0.3) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(255, 119, 198, 0.3) 0%, transparent 50%);"></div>
    </div>

    <!-- Login Card -->
    <div class="relative w-full max-w-md">
      <Card className="backdrop-blur-xl bg-white/80 dark:bg-secondary-800/80 border border-white/20 dark:border-secondary-700/50">
        <!-- Header -->
        <div class="text-center mb-8">
          <div class="flex justify-center mb-6">
            <div class="p-4 bg-gradient-to-br from-primary-500 to-primary-600 rounded-2xl shadow-lg">
              <AcademicCapIcon class="h-12 w-12 text-white" />
            </div>
          </div>
          <h1 class="text-2xl font-bold text-secondary-900 dark:text-white mb-2">
            Welcome Back
          </h1>
          <p class="text-sm text-secondary-600 dark:text-secondary-400">
            Sign in to your Smart School account
          </p>
        </div>

        <!-- Login Form -->
        <form @submit.prevent="handleLogin" class="space-y-6">
          <!-- Email Input -->
          <Input
            v-model="form.email"
            type="email"
            label="Email Address"
            placeholder="Enter your email"
            :iconLeft="AtSymbolIcon"
            :error="errors.email"
            required
            class="transition-all duration-300"
          />

          <!-- Password Input -->
          <Input
            v-model="form.password"
            type="password"
            label="Password"
            placeholder="Enter your password"
            :iconLeft="LockClosedIcon"
            :error="errors.password"
            required
            class="transition-all duration-300"
          />

          <!-- Remember Me & Forgot Password -->
          <div class="flex items-center justify-between">
            <label class="flex items-center">
              <input
                v-model="form.rememberMe"
                type="checkbox"
                class="form-checkbox h-4 w-4 text-primary-600 rounded focus:ring-primary-500 border-secondary-300 dark:border-secondary-600"
              />
              <span class="ml-2 text-sm text-secondary-700 dark:text-secondary-300">
                Remember me
              </span>
            </label>
            <NuxtLink
              to="/auth/forgot-password"
              class="text-sm text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 font-medium transition-colors"
            >
              Forgot password?
            </NuxtLink>
          </div>

          <!-- Login Button -->
          <Button
            type="submit"
            size="lg"
            class="w-full"
            :loading="loading"
            :disabled="!form.email || !form.password"
          >
            <template v-if="!loading">
              <ArrowRightOnRectangleIcon class="h-5 w-5 mr-2" />
              Sign In
            </template>
            <span v-else>Signing in...</span>
          </Button>

          <!-- Error Message -->
          <div
            v-if="errorMessage"
            class="p-4 bg-danger-50 dark:bg-danger-900/20 border border-danger-200 dark:border-danger-800 rounded-xl animate-slide-down"
          >
            <div class="flex items-center">
              <ExclamationTriangleIcon class="h-5 w-5 text-danger-600 dark:text-danger-400 mr-3" />
              <p class="text-sm text-danger-700 dark:text-danger-300">
                {{ errorMessage }}
              </p>
            </div>
          </div>
        </form>

        <!-- Demo Credentials -->
        <div class="mt-8 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
          <div class="flex items-start">
            <InformationCircleIcon class="h-5 w-5 text-blue-600 dark:text-blue-400 mr-3 mt-0.5" />
            <div>
              <h4 class="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">
                Demo Credentials
              </h4>
              <div class="text-xs text-blue-700 dark:text-blue-300 space-y-1">
                <p><strong>Admin:</strong> admin@smartschool.com / admin123</p>
                <p><strong>Teacher:</strong> teacher@smartschool.com / teacher123</p>
                <p><strong>Student:</strong> student@smartschool.com / student123</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="mt-8 text-center">
          <p class="text-xs text-secondary-500 dark:text-secondary-400">
            © 2024 Smart School Management System. All rights reserved.
          </p>
        </div>
      </Card>
    </div>

    <!-- Floating Elements -->
    <div class="absolute top-20 left-10 w-20 h-20 bg-primary-400/20 rounded-full blur-xl animate-bounce-soft" />
    <div class="absolute bottom-20 right-10 w-32 h-32 bg-secondary-400/20 rounded-full blur-xl animate-pulse-soft" />
    <div class="absolute top-1/2 left-1/4 w-16 h-16 bg-success-400/20 rounded-full blur-xl animate-bounce-soft" style="animation-delay: 1s" />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useAppStore } from '~/stores/useApp'
import {
  AcademicCapIcon,
  AtSymbolIcon,
  LockClosedIcon,
  ArrowRightOnRectangleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon
} from '@heroicons/vue/24/outline'
import axios from 'axios'

// Disable layout
definePageMeta({
  layout: false
})

// Store
const app = useAppStore()

// Reactive state
const loading = ref(false)
const errorMessage = ref('')

const form = reactive({
  email: '',
  password: '',
  rememberMe: false
})

const errors = reactive({
  email: '',
  password: ''
})

// Methods
const validateForm = () => {
  let isValid = true
  errors.email = ''
  errors.password = ''

  if (!form.email) {
    errors.email = 'Email is required'
    isValid = false
  } else if (!/\S+@\S+\.\S+/.test(form.email)) {
    errors.email = 'Please enter a valid email'
    isValid = false
  }

  if (!form.password) {
    errors.password = 'Password is required'
    isValid = false
  } else if (form.password.length < 6) {
    errors.password = 'Password must be at least 6 characters'
    isValid = false
  }

  return isValid
}

const handleLogin = async () => {
  errorMessage.value = ''

  if (!validateForm()) {
    return
  }

  loading.value = true

  try {
    const { $config } = useNuxtApp()
    const response = await axios.post($config.public.apiBase + '/auth/login', {
      username: form.email,
      password: form.password
    })

    if (response.data.success) {
      // Store authentication data
      app.token = response.data.data.token
      app.user = response.data.data.user

      // Store in localStorage if remember me is checked
      if (process.client && form.rememberMe) {
        const { storage, STORAGE_KEYS } = await import('@shared/utils')
        await storage.setItem(STORAGE_KEYS.AUTH_TOKEN, response.data.data.token)
        await storage.setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(response.data.data.user))
      }

      // Redirect to dashboard
      await navigateTo('/')
    } else {
      errorMessage.value = response.data.message || 'Login failed'
    }
  } catch (error: any) {
    console.error('Login error:', error)
    
    if (error.response?.status === 401) {
      errorMessage.value = 'Invalid email or password'
    } else if (error.response?.data?.message) {
      errorMessage.value = error.response.data.message
    } else {
      errorMessage.value = 'Login failed. Please try again.'
    }
  } finally {
    loading.value = false
  }
}

// Auto-fill demo credentials function
const fillDemo = (role: string) => {
  switch (role) {
    case 'admin':
      form.email = 'admin@smartschool.com'
      form.password = 'admin123'
      break
    case 'teacher':
      form.email = 'teacher@smartschool.com'
      form.password = 'teacher123'
      break
    case 'student':
      form.email = 'student@smartschool.com'
      form.password = 'student123'
      break
  }
}

// Check if already logged in
onMounted(async () => {
  if (process.client && app.token) {
    await navigateTo('/')
  }
})
</script>

<style scoped>
.backdrop-blur-xl {
  backdrop-filter: blur(16px);
}
</style>