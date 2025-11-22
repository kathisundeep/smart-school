import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  ssr: true,
  compatibilityDate: '2025-09-12',
  css: ['~/assets/css/tailwind.css', '~/assets/css/main.css'],
  modules: [
    '@nuxtjs/tailwindcss', 
    '@pinia/nuxt', 
    'nuxt-icon',
    '@nuxtjs/color-mode',
    '@vueuse/nuxt',
    '@nuxtjs/google-fonts'
  ],
  components: {
    global: true,
    dirs: [
      {
        path: '~/components',
        pathPrefix: false,
      },
      {
        path: '~/components/ui',
        pathPrefix: false,
      },
      {
        path: '~/components/charts',
        pathPrefix: false,
      }
    ]
  },
  googleFonts: {
    families: {
      Inter: [300, 400, 500, 600, 700],
      'Plus Jakarta Sans': [300, 400, 500, 600, 700],
      'Space Grotesk': [300, 400, 500, 600, 700]
    },
    display: 'swap'
  },
  colorMode: {
    preference: 'light',
    fallback: 'light',
    classSuffix: ''
  },
  alias: {
    '@shared': resolve(__dirname, '../shared')
  },
  vite: {
    resolve: {
      alias: {
        '@shared': resolve(__dirname, '../shared')
      }
    },
    optimizeDeps: {
      exclude: ['@capacitor/preferences']
    }
  },
  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:4000/api'
    }
  },
  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {},
    },
  },
})