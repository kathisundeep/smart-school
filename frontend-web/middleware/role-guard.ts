import { useAuthStore } from '~/stores/auth'
import { useRoleBasedMenu } from '~/composables/useRoleBasedMenu'

export default defineNuxtRouteMiddleware((to) => {
  const authStore = useAuthStore()
  const { hasAccessToRoute } = useRoleBasedMenu()
  
  // Skip check for public routes
  const publicRoutes = [
    '/login',
    '/logout',
    '/forgot-password',
    '/reset-password',
    '/activate-account',
    '/parent-registration',
    '/vendor-registration',
    '/super-admin/login'
  ]
  
  const isPublicRoute = publicRoutes.some(route => 
    to.path === route || to.path.startsWith(route + '/')
  )
  
  if (isPublicRoute) {
    return
  }
  
  // Check if user is authenticated
  if (!authStore.isAuthenticated) {
    return navigateTo('/login')
  }
  
  // Check if user has access to the route based on their role
  if (!hasAccessToRoute(to.path)) {
    // Redirect to appropriate dashboard based on role
    const userRole = authStore.user?.role?.toUpperCase()
    
    const dashboardRoutes: Record<string, string> = {
      STUDENT: '/student/dashboard',
      TEACHER: '/teacher/dashboard',
      PARENT: '/parent/dashboard',
      STAFF: '/staff/dashboard',
      ADMIN: '/',
      MANAGEMENT: '/',
      SUPER_ADMIN: '/'
    }
    
    const dashboardRoute = dashboardRoutes[userRole || ''] || '/'
    
    // Show error message
    if (process.client) {
      const { $toast } = useNuxtApp()
      if ($toast) {
        $toast.error('You do not have permission to access this page')
      }
    }
    
    return navigateTo(dashboardRoute)
  }
})