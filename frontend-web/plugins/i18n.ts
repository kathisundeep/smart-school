import { createI18n } from 'vue-i18n'
import en from '~/i18n/en.json'
import te from '~/i18n/te.json'
import hi from '~/i18n/hi.json'

export default defineNuxtPlugin((nuxtApp) => {
  const i18n = createI18n({ 
    legacy: false, 
    globalInjection: true,
    locale: 'en', 
    messages: { en, te, hi } 
  })
  
  nuxtApp.vueApp.use(i18n)
})
