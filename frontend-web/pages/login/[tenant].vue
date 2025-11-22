<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4 sm:px-6 lg:px-8">
    <div class="max-w-md w-full space-y-8">
      <div class="text-center">
        <img 
          v-if="tenantBranding?.logo" 
          :src="tenantBranding.logo" 
          alt="School Logo" 
          class="mx-auto h-16 w-16 sm:h-20 sm:w-20 object-contain mb-4"
        />
        <h2 class="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
          {{ tenantBranding?.name || 'Smart School' }}
        </h2>
        <p class="mt-2 text-sm text-gray-600 dark:text-gray-400">
          {{ t('login_subtitle') }}
        </p>
      </div>
      
      <form class="mt-8 space-y-6" @submit.prevent="handleLogin">
        <div v-if="error" class="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded relative">
          {{ error }}
        </div>
        
        <div class="rounded-md shadow-sm -space-y-px">
          <div>
            <label for="username" class="sr-only">{{ t('username') }}</label>
            <input
              id="username"
              v-model="form.username"
              name="username"
              type="text"
              autocomplete="username"
              required
              :placeholder="t('username')"
              class="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
            />
          </div>
          <div class="relative">
            <label for="password" class="sr-only">{{ t('password') }}</label>
            <input
              id="password"
              v-model="form.password"
              name="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              required
              :placeholder="t('password')"
              class="appearance-none rounded-none relative block w-full px-3 py-2 pr-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
            />
            <button
              type="button"
              @click="showPassword = !showPassword"
              class="absolute inset-y-0 right-0 px-3 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none"
            >
              <Icon 
                :name="showPassword ? 'heroicons:eye-slash' : 'heroicons:eye'" 
                class="h-5 w-5"
              />
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between">
          <div class="flex items-center">
            <input
              id="remember-me"
              v-model="form.rememberMe"
              name="remember-me"
              type="checkbox"
              class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label for="remember-me" class="ml-2 block text-sm text-gray-900 dark:text-gray-300">
              {{ t('remember_me') }}
            </label>
          </div>

          <div class="text-sm">
            <a href="#" class="font-medium text-blue-600 hover:text-blue-500">
              {{ t('forgot_password') }}
            </a>
          </div>
        </div>

        <div>
          <button
            type="submit"
            :disabled="loading"
            class="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span v-if="loading" class="absolute left-0 inset-y-0 flex items-center pl-3">
              <svg class="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            </span>
            {{ loading ? t('logging_in') : t('login') }}
          </button>
        </div>
      </form>
      
      <div class="text-center text-sm text-gray-600 dark:text-gray-400">
        <p>Tenant Code: <strong>{{ tenantCode }}</strong></p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAppStore } from '~/stores/useApp'
import { useI18n } from 'vue-i18n'
import axios from 'axios'

// Use auth layout for login page
definePageMeta({
  layout: 'auth'
})

const app = useAppStore()
const { t } = useI18n()
const route = useRoute()
const config = useRuntimeConfig()

const form = reactive({
  username: '',
  password: '',
  rememberMe: false
})

const loading = ref(false)
const error = ref('')
const showPassword = ref(false)
const tenantCode = computed(() => route.params.tenant as string)
const tenantBranding = ref<any>({})

// Load tenant branding
const loadTenantBranding = async () => {
  try {
    const response = await axios.get(`${config.public.apiBase}/tenants/${tenantCode.value}/branding`)
    if (response.data) {
      tenantBranding.value = response.data
    }
  } catch (error) {
    console.error('Failed to load tenant branding:', error)
    // Use default branding
    tenantBranding.value = {
      name: 'Smart School',
      logo: '/default-logo.png'
    }
  }
}

const handleLogin = async () => {
  error.value = ''
  loading.value = true
  
  try {
    const response = await axios.post(`${config.public.apiBase}/auth/login`, {
      username: form.username,
      password: form.password,
      tenantCode: tenantCode.value
    })
    
    // Store token and user data
    localStorage.setItem('auth-token', response.data.token)
    localStorage.setItem('refresh-token', response.data.refreshToken)
    localStorage.setItem('tenant-code', tenantCode.value)
    localStorage.setItem('user-profile', JSON.stringify(response.data.user))
    
    app.setToken(response.data.token)
    app.setProfile(response.data.user)
    
    // Load tenant branding for the app
    if (response.data.user.schoolId) {
      await app.loadBranding(response.data.user.schoolId)
    }
    
    // Navigate based on role
    switch (response.data.user.role) {
      case 'PARENT':
        await navigateTo('/parent/dashboard')
        break
      case 'STUDENT':
        await navigateTo('/student/dashboard')
        break
      case 'TEACHER':
        await navigateTo('/teacher/dashboard')
        break
      case 'ADMIN':
      case 'SCHOOL_ADMIN':
        await navigateTo('/admin/dashboard')
        break
      default:
        await navigateTo('/')
    }
  } catch (err: any) {
    error.value = err.response?.data?.message || err.message || t('login_failed')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  // Check if already logged in
  const token = localStorage.getItem('auth-token')
  if (token) {
    navigateTo('/')
    return
  }
  
  // Load tenant branding
  loadTenantBranding()
})
</script>

<i18n lang="json">
{
  "en": {
    "login": "Sign in",
    "login_subtitle": "Sign in to your account",
    "username": "Username",
    "password": "Password",
    "remember_me": "Remember me",
    "forgot_password": "Forgot your password?",
    "logging_in": "Signing in...",
    "login_failed": "Invalid username or password"
  },
  "hi": {
    "login": "साइन इन करें",
    "login_subtitle": "अपने खाते में साइन इन करें",
    "username": "उपयोगकर्ता नाम",
    "password": "पासवर्ड",
    "remember_me": "मुझे याद रखें",
    "forgot_password": "पासवर्ड भूल गए?",
    "logging_in": "साइन इन हो रहा है...",
    "login_failed": "अमान्य उपयोगकर्ता नाम या पासवर्ड"
  },
  "te": {
    "login": "సైన్ ఇన్ చేయండి",
    "login_subtitle": "మీ ఖాతాలోకి సైన్ ఇన్ చేయండి",
    "username": "వాడుకరి పేరు",
    "password": "పాస్‌వర్డ్",
    "remember_me": "నన్ను గుర్తుంచుకో",
    "forgot_password": "పాస్‌వర్డ్ మర్చిపోయారా?",
    "logging_in": "సైన్ ఇన్ అవుతోంది...",
    "login_failed": "చెల్లని వాడుకరి పేరు లేదా పాస్‌వర్డ్"
  }
}
</i18n>