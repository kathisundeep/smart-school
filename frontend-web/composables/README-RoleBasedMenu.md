# Role-Based Menu System Documentation

## Overview

The role-based menu system provides dynamic navigation menus based on the authenticated user's role. This ensures users only see menu items relevant to their permissions and responsibilities.

## Components

### 1. useRoleBasedMenu Composable

Location: `/composables/useRoleBasedMenu.ts`

This composable provides:
- `menuSections`: Computed property that returns menu items based on user role
- `hasAccessToRoute(route)`: Check if user has access to a specific route
- `getMenuItemByRoute(route)`: Get menu item details for a specific route
- `userRole`: Current user's role

### 2. Role Guard Middleware

Location: `/middleware/role-guard.ts`

This middleware:
- Checks if user is authenticated
- Validates if user has access to the requested route based on their role
- Redirects to appropriate dashboard if access is denied

### 3. Updated Default Layout

Location: `/layouts/default.vue`

The layout now:
- Uses the role-based menu composable
- Dynamically displays menu items based on user role
- Shows role-specific dashboards

## Supported Roles

### 1. Student
- Access to student dashboard
- View personal attendance, homework, exams, timetable
- Access to library and transport facilities
- View events and media gallery

### 2. Parent
- Access to parent dashboard
- View children's information
- Monitor attendance, homework, and progress reports
- Manage fee payments
- Communication with school

### 3. Teacher
- Access to teacher dashboard
- Manage classes and mark attendance
- Assign and review homework
- Update gradebook
- View personal timetable
- Send notifications

### 4. Admin
- Full access to all administrative features
- Manage enquiries and applications
- Student and staff management
- Academic management (attendance, homework, exams)
- Financial management (fees, expenses)
- Communication tools
- Facility management
- Settings and configuration

### 5. Management
- Strategic overview with analytics
- Core management features
- Financial oversight
- Limited administrative access

### 6. Staff
- Access to staff dashboard
- Task management
- Leave management
- Basic facility access
- View events and notifications

### 7. Super Admin
- Complete access to all features
- No restrictions

## Usage

### In Pages

To protect a page with role-based access:

```vue
<script setup lang="ts">
definePageMeta({
  middleware: ['auth', 'role-guard']
})
</script>
```

### In Components

To check if user has access to a route:

```vue
<script setup lang="ts">
import { useRoleBasedMenu } from '~/composables/useRoleBasedMenu'

const { hasAccessToRoute } = useRoleBasedMenu()

if (hasAccessToRoute('/admin/settings')) {
  // User has access
}
</script>
```

### Adding New Menu Items

1. Open `/composables/useRoleBasedMenu.ts`
2. Add the menu item to `allMenuItems` object
3. Add the item to appropriate role configurations in `menuConfigurations`

Example:
```typescript
// Add to allMenuItems
newFeature: {
  label: 'New Feature',
  to: '/new-feature',
  icon: IconComponent
}

// Add to role configuration
ADMIN: [
  // ... existing sections
  {
    title: 'Features',
    items: [allMenuItems.newFeature]
  }
]
```

## Extending the System

### Adding New Roles

1. Add role configuration in `menuConfigurations` object
2. Add dashboard route in `role-guard.ts` middleware
3. Create role-specific pages as needed

### Adding Permissions

The system is designed to be extended with granular permissions:

1. Use the existing `permissions` array in auth store
2. Check permissions in addition to roles:

```typescript
if (authStore.hasPermission('view_financial_reports')) {
  // Show financial menu items
}
```

## Best Practices

1. Always use role-guard middleware on protected pages
2. Create role-specific dashboards for better UX
3. Group related menu items under sections
4. Use descriptive labels and appropriate icons
5. Test navigation with different user roles
6. Keep menu structure consistent across roles where possible

## Testing

To test different roles:

1. Login with users of different roles
2. Verify menu items displayed correctly
3. Test direct URL access to restricted routes
4. Ensure proper redirects for unauthorized access