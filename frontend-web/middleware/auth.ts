import { useAppStore } from '~/stores/useApp'

export default defineNuxtRouteMiddleware((to, from) => {
  const app = useAppStore()
  
  console.log('Middleware running for route:', to.path, {
    hasProfile: !!app.profile,
    userRole: app.profile?.role,
    hasToken: !!app.token
  })
  
  // List of public routes that don't require authentication
  const publicRoutes = [
    '/login',
    '/logout',
    '/forgot-password',
    '/reset-password',
    '/activate-account',
    '/parent-registration',
    '/vendor-registration',
    '/super-admin/login',
    '/',
    '/support'
  ]
  
  // Handle tenant-specific login routes
  if (to.path.match(/^\/login\/[^/]+$/)) {
    // This is a tenant login page, treat as public
    console.log('Tenant login route detected, allowing access')
    return
  }
  
  // Skip middleware for super admin routes if super admin is logged in
  if (to.path.startsWith('/super-admin/') && to.path !== '/super-admin/login') {
    const tenantCode = process.client ? localStorage.getItem('tenant-code') : null
    const userRole = app.profile?.role?.toLowerCase()
    
    console.log('Super admin route check:', {
      path: to.path,
      tenantCode,
      userRole,
      hasProfile: !!app.profile
    })
    
    if (tenantCode === 'SUPERADMIN' || userRole === 'superadmin' || userRole === 'super_admin') {
      console.log('Super admin access granted')
      return // Allow access to super admin routes
    } else {
      // Not authorized for super admin routes
      console.log('Super admin access denied, redirecting to login')
      return navigateTo('/super-admin/login')
    }
  }
  
  // Check if the route is public
  const isPublicRoute = publicRoutes.some(route => 
    to.path === route || to.path.startsWith(route + '/')
  )
  
  // Check if user is authenticated
  const isAuthenticated = !!(app.token || (process.client && localStorage.getItem('auth-token')))
  
  // If route requires auth and user is not authenticated
  if (!isPublicRoute && !isAuthenticated) {
    // Store the intended destination
    if (process.client) {
      sessionStorage.setItem('redirect-after-login', to.fullPath)
    }
    
    return navigateTo('/login')
  }
  
  // If user is authenticated and trying to access login page
  if (isAuthenticated && (to.path.startsWith('/login') || to.path === '/super-admin/login')) {
    // Redirect based on role
    const userRole = app.profile?.role?.toLowerCase()
    const tenantCode = process.client ? localStorage.getItem('tenant-code') : null
    
    // Super admin redirect
    if (tenantCode === 'SUPERADMIN' || userRole === 'superadmin' || userRole === 'super_admin') {
      return navigateTo('/super-admin/dashboard')
    }
    
    // Regular user redirects
    const roleRedirects: Record<string, string> = {
      student: '/student/dashboard',
      teacher: '/teacher/dashboard',
      parent: '/parent/dashboard',
      management: '/admin/dashboard',
      admin: '/admin/dashboard',
      staff: '/staff/dashboard',
      vendor: '/vendor/dashboard'
    }
    
    return navigateTo(roleRedirects[userRole || ''] || '/admin/dashboard')
  }
  
  // Check role-based access
  if (isAuthenticated && to.path !== '/') {
    const userRole = app.profile?.role?.toLowerCase()
    const tenantCode = process.client ? localStorage.getItem('tenant-code') : null
    
    // Super admin has full access
    if (tenantCode === 'SUPERADMIN' || userRole === 'superadmin' || userRole === 'super_admin') {
      return // Full access
    }
    
    // Define role-based route access
    const roleAccess: Record<string, string[]> = {
      student: ['/student', '/profile', '/settings'],
      teacher: ['/teacher', '/profile', '/settings'],
      parent: ['/parent', '/profile', '/settings'],
      staff: ['/staff', '/profile', '/settings'],
      vendor: ['/vendor', '/profile', '/settings'],
      management: ['*'], // Full access except super admin
      admin: ['*'], // Full access except super admin
      school_admin: ['*'] // Full access except super admin
    }
    
    // Check if user has access to the route
    const allowedPaths = roleAccess[userRole || ''] || []
    
    if (!allowedPaths.includes('*') && !isPublicRoute) {
      const hasAccess = allowedPaths.some(path => to.path.startsWith(path))
      
      if (!hasAccess) {
        // Redirect to user's appropriate dashboard
        const roleRedirects: Record<string, string> = {
          student: '/student/dashboard',
          teacher: '/teacher/dashboard',
          parent: '/parent/dashboard',
          staff: '/staff/dashboard',
          vendor: '/vendor/dashboard'
        }
        return navigateTo(roleRedirects[userRole] || '/admin/dashboard')
      }
    }
  }
})