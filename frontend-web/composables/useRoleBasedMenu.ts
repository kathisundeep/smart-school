import { computed } from 'vue'
import { useAppStore } from '~/stores/useApp'

// Type definitions
interface MenuItem {
  label: string
  to: string
  icon: string
  badge?: string
  badgeVariant?: string
  children?: Omit<MenuItem, 'icon' | 'children'>[]
}

interface MenuSection {
  title: string
  items: MenuItem[]
}

export const useRoleBasedMenu = () => {
  const app = useAppStore()
  
  // Get the user's role from app store
  const userRole = computed(() => {
    const role = app.profile?.role
    return role ? role.toLowerCase() : 'guest'
  })
  
  // Define menu items for each role
  const getMenuByRole = (role: string): MenuSection[] => {
    switch (role) {
      case 'student':
        return [
          {
            title: '',
            items: [
              {
                label: 'Dashboard',
                to: '/student/dashboard',
                icon: 'heroicons:home'
              }
            ]
          },
          {
            title: 'Academic',
            items: [
              {
                label: 'My Classes',
                to: '/student/classes',
                icon: 'heroicons:academic-cap'
              },
              {
                label: 'Attendance',
                to: '/student/attendance',
                icon: 'heroicons:clipboard-document-list'
              },
              {
                label: 'Homework',
                to: '/student/homework',
                icon: 'heroicons:document-text'
              },
              {
                label: 'Timetable',
                to: '/student/timetable',
                icon: 'heroicons:clock'
              },
              {
                label: 'Exams',
                to: '/student/exams',
                icon: 'heroicons:document-check'
              },
              {
                label: 'Results',
                to: '/student/results',
                icon: 'heroicons:chart-bar'
              }
            ]
          },
          {
            title: 'Resources',
            items: [
              {
                label: 'Library',
                to: '/student/library',
                icon: 'heroicons:book-open'
              },
              {
                label: 'Study Materials',
                to: '/student/materials',
                icon: 'heroicons:folder'
              }
            ]
          }
        ]

      case 'parent':
        return [
          {
            title: '',
            items: [
              {
                label: 'Dashboard',
                to: '/parent/dashboard',
                icon: 'heroicons:home'
              }
            ]
          },
          {
            title: 'My Children',
            items: [
              {
                label: 'Children Overview',
                to: '/parent/children',
                icon: 'heroicons:users'
              },
              {
                label: 'Attendance',
                to: '/parent/attendance',
                icon: 'heroicons:clipboard-document-list'
              },
              {
                label: 'Academic Progress',
                to: '/parent/progress',
                icon: 'heroicons:chart-bar'
              },
              {
                label: 'Homework',
                to: '/parent/homework',
                icon: 'heroicons:document-text'
              }
            ]
          },
          {
            title: 'Finance',
            items: [
              {
                label: 'Fee Status',
                to: '/parent/fees',
                icon: 'heroicons:currency-dollar'
              },
              {
                label: 'Payment History',
                to: '/parent/payments',
                icon: 'heroicons:credit-card'
              }
            ]
          },
          {
            title: 'Communication',
            items: [
              {
                label: 'Messages',
                to: '/parent/messages',
                icon: 'heroicons:chat-bubble-left-right'
              },
              {
                label: 'Notifications',
                to: '/parent/notifications',
                icon: 'heroicons:bell'
              },
              {
                label: 'Events',
                to: '/parent/events',
                icon: 'heroicons:calendar-days'
              }
            ]
          }
        ]

      case 'teacher':
        return [
          {
            title: '',
            items: [
              {
                label: 'Dashboard',
                to: '/teacher/dashboard',
                icon: 'heroicons:home'
              }
            ]
          },
          {
            title: 'Teaching',
            items: [
              {
                label: 'My Classes',
                to: '/teacher/classes',
                icon: 'heroicons:academic-cap'
              },
              {
                label: 'Mark Attendance',
                to: '/teacher/attendance',
                icon: 'heroicons:clipboard-document-list',
                children: [
                  { label: 'Today\'s Attendance', to: '/teacher/attendance/today' },
                  { label: 'Attendance History', to: '/teacher/attendance/history' }
                ]
              },
              {
                label: 'Homework',
                to: '/teacher/homework',
                icon: 'heroicons:document-text',
                children: [
                  { label: 'Assign Homework', to: '/teacher/homework/assign' },
                  { label: 'Review Submissions', to: '/teacher/homework/review' }
                ]
              },
              {
                label: 'Gradebook',
                to: '/teacher/gradebook',
                icon: 'heroicons:clipboard-document-check'
              }
            ]
          },
          {
            title: 'Exams',
            items: [
              {
                label: 'Create Exam',
                to: '/teacher/exams/create',
                icon: 'heroicons:document-plus'
              },
              {
                label: 'Grade Exams',
                to: '/teacher/exams/grade',
                icon: 'heroicons:pencil-square'
              },
              {
                label: 'Results',
                to: '/teacher/exams/results',
                icon: 'heroicons:chart-bar'
              }
            ]
          },
          {
            title: 'Communication',
            items: [
              {
                label: 'Parent Messages',
                to: '/teacher/messages',
                icon: 'heroicons:chat-bubble-left-right'
              },
              {
                label: 'Announcements',
                to: '/teacher/announcements',
                icon: 'heroicons:megaphone'
              }
            ]
          }
        ]

      case 'admin':
      case 'school_admin':
      case 'management':
        return [
          {
            title: '',
            items: [
              {
                label: 'Dashboard',
                to: '/admin/dashboard',
                icon: 'heroicons:home'
              }
            ]
          },
          {
            title: 'Enquiries & Admissions',
            items: [
              {
                label: 'Enquiries',
                to: '/enquiries',
                icon: 'heroicons:user-plus',
                children: [
                  { label: 'All Enquiries', to: '/enquiries' },
                  { label: 'New Enquiry', to: '/enquiries/new' }
                ]
              },
              {
                label: 'Applications',
                to: '/applications',
                icon: 'heroicons:clipboard-document-list',
                badge: '5',
                badgeVariant: 'warning'
              }
            ]
          },
          {
            title: 'Core Management',
            items: [
              {
                label: 'Students',
                to: '/students',
                icon: 'heroicons:user-group'
              },
              {
                label: 'Staff',
                to: '/staff',
                icon: 'heroicons:academic-cap'
              },
              {
                label: 'Classes & Sections',
                to: '/classes',
                icon: 'heroicons:building-library'
              }
            ]
          },
          {
            title: 'Academic',
            items: [
              {
                label: 'Attendance',
                to: '/attendance',
                icon: 'heroicons:clipboard-document-list'
              },
              {
                label: 'Homework',
                to: '/homework',
                icon: 'heroicons:document-text'
              },
              {
                label: 'Timetable',
                to: '/timetable',
                icon: 'heroicons:clock'
              },
              {
                label: 'Exams',
                to: '/exams',
                icon: 'heroicons:document-check'
              }
            ]
          },
          {
            title: 'Finance',
            items: [
              {
                label: 'Fees',
                to: '/fees',
                icon: 'heroicons:currency-dollar',
                children: [
                  { label: 'Fee Structure', to: '/fees' },
                  { label: 'Collect Fees', to: '/fees/collect' }
                ]
              },
              {
                label: 'Expenses',
                to: '/expenses',
                icon: 'heroicons:credit-card'
              },
              {
                label: 'Reports',
                to: '/finance/reports',
                icon: 'heroicons:chart-bar'
              }
            ]
          },
          {
            title: 'Communication',
            items: [
              {
                label: 'Notifications',
                to: '/notifications',
                icon: 'heroicons:bell',
                children: [
                  { label: 'View Notifications', to: '/notifications' },
                  { label: 'Send Notification', to: '/notifications/send' }
                ]
              },
              {
                label: 'Events',
                to: '/events',
                icon: 'heroicons:calendar-days'
              },
              {
                label: 'Media Gallery',
                to: '/media',
                icon: 'heroicons:photo'
              }
            ]
          },
          {
            title: 'Settings',
            items: [
              {
                label: 'School Settings',
                to: '/settings/school',
                icon: 'heroicons:cog-6-tooth'
              },
              {
                label: 'User Management',
                to: '/settings/users',
                icon: 'heroicons:users'
              },
              {
                label: 'Roles & Permissions',
                to: '/settings/roles',
                icon: 'heroicons:shield-check'
              }
            ]
          }
        ]

      case 'staff':
        return [
          {
            title: '',
            items: [
              {
                label: 'Dashboard',
                to: '/staff/dashboard',
                icon: 'heroicons:home'
              }
            ]
          },
          {
            title: 'Tasks',
            items: [
              {
                label: 'My Tasks',
                to: '/staff/tasks',
                icon: 'heroicons:clipboard-document-list'
              },
              {
                label: 'Leave Requests',
                to: '/staff/leaves',
                icon: 'heroicons:calendar'
              }
            ]
          },
          {
            title: 'Facilities',
            items: [
              {
                label: 'Transport',
                to: '/staff/transport',
                icon: 'heroicons:truck'
              },
              {
                label: 'Hostel',
                to: '/staff/hostel',
                icon: 'heroicons:building-office-2'
              },
              {
                label: 'Inventory',
                to: '/staff/inventory',
                icon: 'heroicons:archive-box'
              }
            ]
          }
        ]

      case 'superadmin':
      case 'super_admin':
        // Super admin menu items - will be used in super-admin layout
        return [
          {
            title: '',
            items: [
              {
                label: 'Dashboard',
                to: '/super-admin/dashboard',
                icon: 'heroicons:home'
              }
            ]
          },
          {
            title: 'School Management',
            items: [
              {
                label: 'All Schools',
                to: '/super-admin/dashboard',
                icon: 'heroicons:building-office-2'
              },
              {
                label: 'Add New School',
                to: '/super-admin/schools/new',
                icon: 'heroicons:plus-circle'
              },
              {
                label: 'Subscription Plans',
                to: '/super-admin/subscriptions',
                icon: 'heroicons:credit-card'
              }
            ]
          },
          {
            title: 'System',
            items: [
              {
                label: 'Global Users',
                to: '/super-admin/users',
                icon: 'heroicons:users'
              },
              {
                label: 'System Logs',
                to: '/super-admin/logs',
                icon: 'heroicons:document-text'
              },
              {
                label: 'Backups',
                to: '/super-admin/backups',
                icon: 'heroicons:archive-box'
              },
              {
                label: 'API Keys',
                to: '/super-admin/api-keys',
                icon: 'heroicons:key'
              }
            ]
          },
          {
            title: 'Settings',
            items: [
              {
                label: 'System Settings',
                to: '/super-admin/settings',
                icon: 'heroicons:cog-6-tooth'
              },
              {
                label: 'Email Templates',
                to: '/super-admin/email-templates',
                icon: 'heroicons:envelope'
              },
              {
                label: 'Integrations',
                to: '/super-admin/integrations',
                icon: 'heroicons:puzzle-piece'
              }
            ]
          }
        ]

      default:
        // Guest or unknown role - return minimal menu
        return [
          {
            title: '',
            items: [
              {
                label: 'Home',
                to: '/',
                icon: 'heroicons:home'
              },
              {
                label: 'Login',
                to: '/login',
                icon: 'heroicons:arrow-right-on-rectangle'
              }
            ]
          }
        ]
    }
  }
  
  // Computed menu sections based on role
  const menuSections = computed(() => getMenuByRole(userRole.value))
  
  // Helper to check if a route is accessible by the current user
  const hasAccess = (route: string): boolean => {
    const sections = menuSections.value
    
    for (const section of sections) {
      for (const item of section.items) {
        if (item.to === route) return true
        
        if (item.children) {
          for (const child of item.children) {
            if (child.to === route) return true
          }
        }
      }
    }
    
    return false
  }
  
  // Get menu item by route
  const getMenuItemByRoute = (route: string): MenuItem | null => {
    const sections = menuSections.value
    
    for (const section of sections) {
      for (const item of section.items) {
        if (item.to === route) return item
        
        if (item.children) {
          for (const child of item.children) {
            if (child.to === route) return { ...child, icon: item.icon }
          }
        }
      }
    }
    
    return null
  }
  
  return {
    menuSections,
    hasAccess,
    getMenuItemByRoute,
    userRole
  }
}