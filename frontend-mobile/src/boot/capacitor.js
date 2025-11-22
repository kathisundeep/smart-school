import { boot } from 'quasar/wrappers'
import { Capacitor } from '@capacitor/core'
import { StatusBar } from '@capacitor/status-bar'
import { SplashScreen } from '@capacitor/splash-screen'
import { Keyboard } from '@capacitor/keyboard'
import { App } from '@capacitor/app'
import { platform } from '@shared/utils'

export default boot(async ({ router }) => {
  if (!Capacitor.isNativePlatform()) return

  // Configure status bar
  if (platform.isIOS || platform.isAndroid) {
    try {
      await StatusBar.setStyle({ style: 'light' })
      await StatusBar.setBackgroundColor({ color: '#1976D2' })
    } catch (e) {
      console.warn('StatusBar plugin not available')
    }
  }

  // Hide splash screen
  try {
    await SplashScreen.hide()
  } catch (e) {
    console.warn('SplashScreen plugin not available')
  }

  // Configure keyboard
  if (platform.isIOS) {
    try {
      await Keyboard.setAccessoryBarVisible({ isVisible: true })
    } catch (e) {
      console.warn('Keyboard plugin not available')
    }
  }

  // Handle back button
  if (platform.isAndroid) {
    App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back()
      } else {
        App.exitApp()
      }
    })
  }

  // Handle app state changes
  App.addListener('appStateChange', ({ isActive }) => {
    console.log('App state changed. Is active?', isActive)
    if (isActive) {
      // App became active - check for updates, refresh data, etc.
    }
  })

  // Handle deep links
  App.addListener('appUrlOpen', (data) => {
    console.log('App opened with URL:', data.url)
    // Parse URL and navigate accordingly
    const url = new URL(data.url)
    const path = url.pathname
    if (path) {
      router.push(path)
    }
  })
})