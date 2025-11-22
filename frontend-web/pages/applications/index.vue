<template>
  <div>
    <PageHeader title="Applications" :breadcrumbs="breadcrumbs">
      <template #actions>
        <NuxtLink to="/applications/new">
          <button class="btn-primary">
            <Icon name="mdi:plus" class="mr-2" />
            New Application
          </button>
        </NuxtLink>
      </template>
    </PageHeader>

    <div class="card">
      <!-- Filters -->
      <div class="p-4 border-b">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              v-model="filters.search"
              type="text"
              placeholder="Search by name, phone, application#..."
              class="input"
              @input="debouncedSearch"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select v-model="filters.status" class="input" @change="fetchApplications">
              <option value="">All</option>
              <option value="submitted">Submitted</option>
              <option value="under-review">Under Review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="enrolled">Enrolled</option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Grade</label>
            <select v-model="filters.grade" class="input" @change="fetchApplications">
              <option value="">All Grades</option>
              <option v-for="cls in classes" :key="cls.id" :value="cls.name">
                {{ cls.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
            <select v-model="filters.academicYear" class="input" @change="fetchApplications">
              <option value="">All Years</option>
              <option value="2024-25">2024-25</option>
              <option value="2025-26">2025-26</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Application #
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Student Name
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Parents
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Grade
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Documents
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Applied On
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="application in applications" :key="application.id" class="hover:bg-gray-50">
              <td class="px-4 py-3">
                <NuxtLink :to="`/applications/${application.id}`" class="text-blue-600 hover:text-blue-800">
                  {{ application.applicationNumber }}
                </NuxtLink>
              </td>
              <td class="px-4 py-3">
                {{ application.firstName }} {{ application.lastName }}
              </td>
              <td class="px-4 py-3">
                <div class="text-sm">
                  <div>Father: {{ application.fatherName }}</div>
                  <div class="text-gray-500">{{ application.fatherPhone }}</div>
                </div>
              </td>
              <td class="px-4 py-3">{{ application.applyingForGrade }}</td>
              <td class="px-4 py-3">
                <span :class="getStatusBadgeClass(application.status)">
                  {{ formatStatus(application.status) }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span v-if="application.documents?.length > 0" class="text-sm text-gray-600">
                  <Icon name="mdi:paperclip" class="inline mr-1" />
                  {{ application.documents.length }}
                </span>
                <span v-else class="text-sm text-gray-400">-</span>
              </td>
              <td class="px-4 py-3 text-sm">
                {{ formatDate(application.createdAt) }}
              </td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <NuxtLink :to="`/applications/${application.id}`">
                    <button class="text-gray-600 hover:text-gray-800" title="View">
                      <Icon name="mdi:eye" />
                    </button>
                  </NuxtLink>
                  <NuxtLink v-if="canEdit(application)" :to="`/applications/${application.id}/edit`">
                    <button class="text-blue-600 hover:text-blue-800" title="Edit">
                      <Icon name="mdi:pencil" />
                    </button>
                  </NuxtLink>
                  <button 
                    v-if="canApprove(application)" 
                    @click="showApprovalModal(application)"
                    class="text-green-600 hover:text-green-800"
                    title="Review"
                  >
                    <Icon name="mdi:check-circle" />
                  </button>
                  <button 
                    v-if="canEnroll(application)" 
                    @click="enrollStudent(application)"
                    class="text-purple-600 hover:text-purple-800"
                    title="Enroll"
                  >
                    <Icon name="mdi:school" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="p-4 border-t" v-if="pagination.totalPages > 1">
        <Pagination 
          :current-page="pagination.page" 
          :total-pages="pagination.totalPages"
          @change="changePage"
        />
      </div>

      <!-- Empty State -->
      <div v-if="applications.length === 0 && !loading" class="p-8 text-center">
        <Icon name="mdi:file-document-outline" class="text-4xl text-gray-400 mb-2" />
        <p class="text-gray-500">No applications found</p>
      </div>
    </div>

    <!-- Approval Modal -->
    <Modal v-model="showApproval" :title="`Review Application ${selectedApplication?.applicationNumber}`" size="lg">
      <form @submit.prevent="submitApproval">
        <div class="space-y-4">
          <div>
            <label class="label required">Decision</label>
            <div class="grid grid-cols-2 gap-4">
              <label class="flex items-center space-x-2 p-3 border rounded-lg cursor-pointer"
                     :class="approvalForm.decision === 'approve' ? 'border-green-500 bg-green-50' : ''">
                <input v-model="approvalForm.decision" type="radio" value="approve" class="text-green-600" />
                <span>Approve</span>
              </label>
              <label class="flex items-center space-x-2 p-3 border rounded-lg cursor-pointer"
                     :class="approvalForm.decision === 'reject' ? 'border-red-500 bg-red-50' : ''">
                <input v-model="approvalForm.decision" type="radio" value="reject" class="text-red-600" />
                <span>Reject</span>
              </label>
            </div>
          </div>
          
          <div v-if="approvalForm.decision === 'reject'">
            <label class="label required">Rejection Reason</label>
            <textarea
              v-model="approvalForm.rejectionReason"
              rows="3"
              class="input"
              required
            ></textarea>
          </div>
          
          <div>
            <label class="label">Review Notes</label>
            <textarea
              v-model="approvalForm.notes"
              rows="3"
              class="input"
              placeholder="Additional notes about the application..."
            ></textarea>
          </div>
        </div>
        
        <div class="mt-6 flex justify-end space-x-3">
          <button type="button" @click="showApproval = false" class="btn-secondary">
            Cancel
          </button>
          <button 
            type="submit" 
            class="btn-primary"
            :class="approvalForm.decision === 'reject' ? 'bg-red-600 hover:bg-red-700' : ''"
          >
            {{ approvalForm.decision === 'approve' ? 'Approve Application' : 'Reject Application' }}
          </button>
        </div>
      </form>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { useAuthStore } from '~/stores/useAuthStore'
import { formatDate } from '~/utils/date'
import { debounce } from '~/utils/helpers'

const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError, confirm } = useToast()
const authStore = useAuthStore()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Applications', to: '/applications' }
]

const loading = ref(false)
const applications = ref([])
const classes = ref([])
const pagination = ref({
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0
})

const filters = ref({
  search: '',
  status: '',
  grade: '',
  academicYear: ''
})

const showApproval = ref(false)
const selectedApplication = ref(null)
const approvalForm = ref({
  decision: 'approve',
  rejectionReason: '',
  notes: ''
})

const debouncedSearch = debounce(() => {
  pagination.value.page = 1
  fetchApplications()
}, 300)

const fetchApplications = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      limit: pagination.value.limit,
      ...filters.value
    }
    
    const response = await $api.get('/api/applications', { params })
    applications.value = response.data.data
    pagination.value = response.data.pagination
  } catch (error) {
    showError('Failed to load applications')
  } finally {
    loading.value = false
  }
}

const fetchClasses = async () => {
  try {
    const response = await $api.get('/api/classes')
    classes.value = response.data
  } catch (error) {
    console.error('Failed to load classes:', error)
  }
}

const changePage = (page) => {
  pagination.value.page = page
  fetchApplications()
}

const formatStatus = (status) => {
  return status.split('-').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1)
  ).join(' ')
}

const getStatusBadgeClass = (status) => {
  const classes = {
    'submitted': 'badge badge-blue',
    'under-review': 'badge badge-yellow',
    'approved': 'badge badge-green',
    'rejected': 'badge badge-red',
    'enrolled': 'badge badge-purple'
  }
  return classes[status] || 'badge badge-gray'
}

const canEdit = (application) => {
  return ['submitted', 'under-review'].includes(application.status)
}

const canApprove = (application) => {
  return application.status === 'under-review' && 
         authStore.hasPermission('application.approve')
}

const canEnroll = (application) => {
  return application.status === 'approved' &&
         authStore.hasPermission('student.create')
}

const showApprovalModal = (application) => {
  selectedApplication.value = application
  approvalForm.value = {
    decision: 'approve',
    rejectionReason: '',
    notes: ''
  }
  showApproval.value = true
}

const submitApproval = async () => {
  try {
    if (approvalForm.value.decision === 'approve') {
      await $api.post(`/api/applications/${selectedApplication.value.id}/approve`, {
        notes: approvalForm.value.notes
      })
      showSuccess('Application approved successfully')
    } else {
      await $api.post(`/api/applications/${selectedApplication.value.id}/reject`, {
        reason: approvalForm.value.rejectionReason,
        notes: approvalForm.value.notes
      })
      showSuccess('Application rejected')
    }
    
    showApproval.value = false
    fetchApplications()
  } catch (error) {
    showError('Failed to process application')
  }
}

const enrollStudent = async (application) => {
  const confirmed = await confirm(
    'Enroll Student',
    `Are you sure you want to enroll ${application.firstName} ${application.lastName}? This will create a student account.`
  )
  
  if (confirmed) {
    router.push(`/students/enroll/${application.id}`)
  }
}

onMounted(() => {
  fetchApplications()
  fetchClasses()
})
</script>