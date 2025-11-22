<template>
  <div>
    <PageHeader title="Roles & Permissions" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="showCreateModal = true">
          <Icon name="mdi:shield-plus" class="mr-2" />
          Create Role
        </Button>
      </template>
    </PageHeader>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Roles List -->
      <Card class="lg:col-span-1">
        <template #header>
          <h3 class="text-lg font-semibold">Roles</h3>
        </template>
        <div class="space-y-2">
          <div
            v-for="role in roles"
            :key="role.id"
            @click="selectRole(role)"
            :class="[
              'p-4 rounded-lg cursor-pointer transition-colors border',
              selectedRole?.id === role.id
                ? 'bg-primary-50 border-primary-300'
                : 'hover:bg-gray-50 border-gray-200'
            ]"
          >
            <div class="flex items-start justify-between">
              <div>
                <h4 class="font-medium">{{ role.name }}</h4>
                <p class="text-sm text-gray-600 mt-1">{{ role.description }}</p>
                <div class="flex items-center mt-2 text-sm text-gray-500">
                  <Icon name="mdi:account-group" class="mr-1" />
                  <span>{{ role.userCount }} users</span>
                </div>
              </div>
              <Badge v-if="role.isSystem" variant="secondary" size="sm">
                System
              </Badge>
            </div>
          </div>
        </div>
      </Card>

      <!-- Permissions -->
      <Card class="lg:col-span-2">
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold">
              {{ selectedRole ? `${selectedRole.name} Permissions` : 'Select a Role' }}
            </h3>
            <div v-if="selectedRole && !selectedRole.isSystem" class="flex space-x-2">
              <Button variant="outline" size="sm" @click="editRole">
                <Icon name="mdi:pencil" class="mr-2" />
                Edit
              </Button>
              <Button variant="outline" size="sm" @click="deleteRole" class="text-red-600">
                <Icon name="mdi:delete" class="mr-2" />
                Delete
              </Button>
            </div>
          </div>
        </template>

        <div v-if="selectedRole" class="space-y-6">
          <div v-for="category in permissionCategories" :key="category.name">
            <div class="flex items-center justify-between mb-3">
              <h4 class="font-medium">{{ category.name }}</h4>
              <button
                @click="toggleCategory(category)"
                class="text-sm text-primary-600 hover:text-primary-700"
              >
                {{ isCategoryFullySelected(category) ? 'Deselect All' : 'Select All' }}
              </button>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label
                v-for="permission in category.permissions"
                :key="permission.key"
                class="flex items-start p-3 border rounded-lg hover:bg-gray-50"
              >
                <input
                  v-model="selectedRole.permissions"
                  :value="permission.key"
                  type="checkbox"
                  class="rounded border-gray-300 text-primary-600 mt-1"
                  :disabled="selectedRole.isSystem"
                />
                <div class="ml-3">
                  <p class="font-medium text-sm">{{ permission.name }}</p>
                  <p class="text-xs text-gray-600">{{ permission.description }}</p>
                </div>
              </label>
            </div>
          </div>

          <div v-if="!selectedRole.isSystem" class="flex justify-end pt-4 border-t">
            <Button variant="primary" @click="savePermissions" :loading="saving">
              Save Permissions
            </Button>
          </div>
        </div>

        <div v-else class="flex items-center justify-center h-64 text-gray-500">
          <div class="text-center">
            <Icon name="mdi:shield-lock" class="text-6xl text-gray-400 mb-4" />
            <p>Select a role to view and manage permissions</p>
          </div>
        </div>
      </Card>
    </div>

    <!-- Create/Edit Role Modal -->
    <Modal v-model:show="showCreateModal" :title="editingRole ? 'Edit Role' : 'Create Role'" size="md">
      <form @submit.prevent="saveRole" class="space-y-4">
        <Input
          v-model="roleForm.name"
          label="Role Name"
          placeholder="e.g., Department Head"
          required
        />
        <Textarea
          v-model="roleForm.description"
          label="Description"
          placeholder="Brief description of this role's responsibilities"
          rows="3"
          required
        />

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">Base Permissions</label>
          <Select
            v-model="roleForm.baseRole"
            :options="[
              { value: '', label: 'Start from scratch' },
              { value: 'teacher', label: 'Copy from Teacher' },
              { value: 'staff', label: 'Copy from Staff' },
              { value: 'accountant', label: 'Copy from Accountant' }
            ]"
          />
          <p class="text-xs text-gray-500 mt-1">
            You can customize permissions after creating the role
          </p>
        </div>

        <div class="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="ghost" @click="closeCreateModal">Cancel</Button>
          <Button type="submit" variant="primary" :loading="creating">
            {{ editingRole ? 'Update' : 'Create' }} Role
          </Button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Settings', to: '/settings' },
  { label: 'Roles & Permissions', to: '/settings/roles' }
]

const roles = ref([
  {
    id: 1,
    name: 'Administrator',
    description: 'Full system access with all permissions',
    userCount: 3,
    isSystem: true,
    permissions: ['*'] // All permissions
  },
  {
    id: 2,
    name: 'Teacher',
    description: 'Can manage classes, students, attendance, and homework',
    userCount: 45,
    isSystem: true,
    permissions: [
      'view_students', 'manage_attendance', 'manage_homework', 'manage_grades',
      'view_timetable', 'send_notifications', 'view_reports'
    ]
  },
  {
    id: 3,
    name: 'Accountant',
    description: 'Manages fees, expenses, and financial reports',
    userCount: 2,
    isSystem: true,
    permissions: [
      'manage_fees', 'view_fees', 'manage_expenses', 'view_financial_reports',
      'generate_invoices', 'manage_payment_methods'
    ]
  },
  {
    id: 4,
    name: 'Department Head',
    description: 'Extended teacher permissions with department management',
    userCount: 8,
    isSystem: false,
    permissions: [
      'view_students', 'manage_attendance', 'manage_homework', 'manage_grades',
      'view_timetable', 'send_notifications', 'view_reports', 'manage_teachers',
      'approve_leave', 'manage_department_budget'
    ]
  },
  {
    id: 5,
    name: 'Receptionist',
    description: 'Manages enquiries and basic administrative tasks',
    userCount: 2,
    isSystem: false,
    permissions: [
      'manage_enquiries', 'view_students', 'view_staff', 'send_notifications',
      'manage_visitors', 'view_events'
    ]
  }
])

const permissionCategories = [
  {
    name: 'Student Management',
    permissions: [
      { key: 'view_students', name: 'View Students', description: 'View student profiles and information' },
      { key: 'manage_students', name: 'Manage Students', description: 'Add, edit, and delete student records' },
      { key: 'manage_admissions', name: 'Manage Admissions', description: 'Handle student admission process' },
      { key: 'manage_student_documents', name: 'Manage Documents', description: 'Upload and manage student documents' }
    ]
  },
  {
    name: 'Academic Management',
    permissions: [
      { key: 'manage_attendance', name: 'Manage Attendance', description: 'Mark and edit attendance records' },
      { key: 'view_attendance', name: 'View Attendance', description: 'View attendance reports' },
      { key: 'manage_homework', name: 'Manage Homework', description: 'Assign and review homework' },
      { key: 'manage_grades', name: 'Manage Grades', description: 'Enter and modify student grades' },
      { key: 'manage_exams', name: 'Manage Exams', description: 'Create and schedule exams' },
      { key: 'view_timetable', name: 'View Timetable', description: 'View class timetables' },
      { key: 'manage_timetable', name: 'Manage Timetable', description: 'Create and modify timetables' }
    ]
  },
  {
    name: 'Financial Management',
    permissions: [
      { key: 'view_fees', name: 'View Fees', description: 'View fee structures and payments' },
      { key: 'manage_fees', name: 'Manage Fees', description: 'Create fee structures and collect payments' },
      { key: 'manage_expenses', name: 'Manage Expenses', description: 'Record and track expenses' },
      { key: 'view_financial_reports', name: 'View Reports', description: 'Access financial reports' },
      { key: 'generate_invoices', name: 'Generate Invoices', description: 'Create and send invoices' },
      { key: 'manage_payment_methods', name: 'Payment Methods', description: 'Configure payment options' }
    ]
  },
  {
    name: 'Staff Management',
    permissions: [
      { key: 'view_staff', name: 'View Staff', description: 'View staff profiles' },
      { key: 'manage_staff', name: 'Manage Staff', description: 'Add, edit, and remove staff' },
      { key: 'manage_teachers', name: 'Manage Teachers', description: 'Assign teachers to classes' },
      { key: 'approve_leave', name: 'Approve Leave', description: 'Review and approve leave requests' },
      { key: 'manage_payroll', name: 'Manage Payroll', description: 'Process staff salaries' }
    ]
  },
  {
    name: 'Communication',
    permissions: [
      { key: 'send_notifications', name: 'Send Notifications', description: 'Send announcements and alerts' },
      { key: 'manage_events', name: 'Manage Events', description: 'Create and manage school events' },
      { key: 'view_events', name: 'View Events', description: 'View school calendar and events' },
      { key: 'manage_enquiries', name: 'Manage Enquiries', description: 'Handle admission enquiries' }
    ]
  },
  {
    name: 'System Settings',
    permissions: [
      { key: 'manage_users', name: 'Manage Users', description: 'Create and manage user accounts' },
      { key: 'manage_roles', name: 'Manage Roles', description: 'Create and modify user roles' },
      { key: 'manage_school_settings', name: 'School Settings', description: 'Configure school preferences' },
      { key: 'view_reports', name: 'View Reports', description: 'Access various system reports' },
      { key: 'manage_backups', name: 'Manage Backups', description: 'Create and restore backups' }
    ]
  }
]

const selectedRole = ref<any>(null)
const showCreateModal = ref(false)
const editingRole = ref<any>(null)
const saving = ref(false)
const creating = ref(false)

const roleForm = reactive({
  name: '',
  description: '',
  baseRole: ''
})

const selectRole = (role: any) => {
  selectedRole.value = role
}

const isCategoryFullySelected = (category: any) => {
  if (!selectedRole.value) return false
  if (selectedRole.value.permissions.includes('*')) return true
  
  return category.permissions.every((p: any) => 
    selectedRole.value.permissions.includes(p.key)
  )
}

const toggleCategory = (category: any) => {
  if (!selectedRole.value || selectedRole.value.isSystem) return
  
  const isFullySelected = isCategoryFullySelected(category)
  const categoryPermissions = category.permissions.map((p: any) => p.key)
  
  if (isFullySelected) {
    selectedRole.value.permissions = selectedRole.value.permissions.filter(
      (p: string) => !categoryPermissions.includes(p)
    )
  } else {
    const newPermissions = categoryPermissions.filter(
      (p: string) => !selectedRole.value.permissions.includes(p)
    )
    selectedRole.value.permissions.push(...newPermissions)
  }
}

const editRole = () => {
  if (!selectedRole.value || selectedRole.value.isSystem) return
  
  editingRole.value = selectedRole.value
  roleForm.name = selectedRole.value.name
  roleForm.description = selectedRole.value.description
  showCreateModal.value = true
}

const deleteRole = async () => {
  if (!selectedRole.value || selectedRole.value.isSystem) return
  
  if (confirm(`Delete role "${selectedRole.value.name}"? Users with this role will need to be reassigned.`)) {
    try {
      roles.value = roles.value.filter(r => r.id !== selectedRole.value.id)
      selectedRole.value = null
      showSuccess('Role deleted successfully')
    } catch (error) {
      showError('Failed to delete role')
    }
  }
}

const saveRole = async () => {
  creating.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    if (editingRole.value) {
      // Update existing role
      editingRole.value.name = roleForm.name
      editingRole.value.description = roleForm.description
      showSuccess('Role updated successfully')
    } else {
      // Create new role
      const basePermissions = roleForm.baseRole 
        ? roles.value.find(r => r.name.toLowerCase() === roleForm.baseRole)?.permissions || []
        : []
      
      const newRole = {
        id: Date.now(),
        name: roleForm.name,
        description: roleForm.description,
        userCount: 0,
        isSystem: false,
        permissions: [...basePermissions]
      }
      
      roles.value.push(newRole)
      selectedRole.value = newRole
      showSuccess('Role created successfully')
    }
    
    closeCreateModal()
  } catch (error) {
    showError('Failed to save role')
  } finally {
    creating.value = false
  }
}

const savePermissions = async () => {
  saving.value = true
  try {
    await new Promise(resolve => setTimeout(resolve, 1000))
    showSuccess('Permissions updated successfully')
  } catch (error) {
    showError('Failed to save permissions')
  } finally {
    saving.value = false
  }
}

const closeCreateModal = () => {
  showCreateModal.value = false
  editingRole.value = null
  roleForm.name = ''
  roleForm.description = ''
  roleForm.baseRole = ''
}
</script>