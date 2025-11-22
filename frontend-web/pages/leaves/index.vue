<template>
  <div>
    <PageHeader title="Leave Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <button 
          v-if="canApplyLeave"
          @click="showLeaveModal = true" 
          class="btn-primary"
        >
          <Icon name="mdi:calendar-plus" class="mr-2" />
          Apply Leave
        </button>
      </template>
    </PageHeader>

    <!-- Leave Balance (for staff) -->
    <div v-if="userRole === 'staff' && leaveBalance" class="mb-6">
      <h3 class="text-lg font-semibold mb-3">Leave Balance {{ currentYear }}</h3>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div v-for="leave in leaveBalance" :key="leave.type" class="card">
          <div class="card-body">
            <p class="text-sm text-gray-600 capitalize">{{ leave.type }} Leave</p>
            <p class="text-2xl font-bold">{{ leave.balance }}</p>
            <div class="text-xs text-gray-500 mt-1">
              <span>Used: {{ leave.taken }}</span>
              <span class="mx-1">|</span>
              <span>Total: {{ leave.entitled }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="card mb-6">
      <div class="p-4">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label class="label">Status</label>
            <select v-model="filters.status" @change="fetchLeaves" class="input">
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <div>
            <label class="label">Leave Type</label>
            <select v-model="filters.leaveType" @change="fetchLeaves" class="input">
              <option value="">All Types</option>
              <option value="casual">Casual</option>
              <option value="sick">Sick</option>
              <option value="earned">Earned</option>
              <option value="unpaid">Unpaid</option>
            </select>
          </div>
          <div v-if="canViewAllLeaves">
            <label class="label">Staff Member</label>
            <select v-model="filters.staffId" @change="fetchLeaves" class="input">
              <option value="">All Staff</option>
              <option v-for="staff in staffList" :key="staff.id" :value="staff.id">
                {{ staff.user.name }}
              </option>
            </select>
          </div>
          <div class="flex items-end">
            <button @click="resetFilters" class="btn-secondary">
              <Icon name="mdi:refresh" class="mr-2" />
              Reset
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Leave Requests Table -->
    <div class="card">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Staff Member
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Leave Type
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Duration
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Days
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Reason
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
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
            <tr v-for="leave in leaves" :key="leave.id" class="hover:bg-gray-50">
              <td class="px-4 py-3">
                <div class="flex items-center">
                  <div class="h-10 w-10 flex-shrink-0">
                    <img
                      v-if="leave.staff.user.profilePicture"
                      :src="leave.staff.user.profilePicture"
                      :alt="leave.staff.user.name"
                      class="h-10 w-10 rounded-full"
                    />
                    <div v-else class="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                      <Icon name="mdi:account" class="text-gray-600" />
                    </div>
                  </div>
                  <div class="ml-4">
                    <div class="text-sm font-medium text-gray-900">
                      {{ leave.staff.user.name }}
                    </div>
                    <div class="text-sm text-gray-500">
                      {{ leave.staff.designation }}
                    </div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 text-sm capitalize">
                {{ leave.leaveType }}
              </td>
              <td class="px-4 py-3 text-sm">
                {{ formatDate(leave.startDate) }} - {{ formatDate(leave.endDate) }}
              </td>
              <td class="px-4 py-3 text-sm font-medium">
                {{ calculateDays(leave.startDate, leave.endDate) }}
              </td>
              <td class="px-4 py-3 text-sm">
                <div class="max-w-xs truncate" :title="leave.reason">
                  {{ leave.reason }}
                </div>
              </td>
              <td class="px-4 py-3">
                <span :class="getStatusBadge(leave.status)">
                  {{ formatStatus(leave.status) }}
                </span>
              </td>
              <td class="px-4 py-3 text-sm">
                {{ formatDate(leave.createdAt) }}
              </td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <button 
                    @click="viewDetails(leave)"
                    class="text-gray-600 hover:text-gray-800"
                    title="View Details"
                  >
                    <Icon name="mdi:eye" />
                  </button>
                  <button
                    v-if="canApproveLeave && leave.status === 'pending'"
                    @click="approveLeave(leave)"
                    class="text-green-600 hover:text-green-800"
                    title="Approve"
                  >
                    <Icon name="mdi:check" />
                  </button>
                  <button
                    v-if="canApproveLeave && leave.status === 'pending'"
                    @click="rejectLeave(leave)"
                    class="text-red-600 hover:text-red-800"
                    title="Reject"
                  >
                    <Icon name="mdi:close" />
                  </button>
                  <button
                    v-if="isOwnLeave(leave) && leave.status === 'pending'"
                    @click="cancelLeave(leave)"
                    class="text-red-600 hover:text-red-800"
                    title="Cancel"
                  >
                    <Icon name="mdi:trash-can" />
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
      <div v-if="leaves.length === 0 && !loading" class="p-8 text-center">
        <Icon name="mdi:calendar-remove" class="text-4xl text-gray-400 mb-2" />
        <p class="text-gray-500">No leave requests found</p>
      </div>
    </div>

    <!-- Leave Application Modal -->
    <Modal v-model="showLeaveModal" title="Apply for Leave" size="lg">
      <form @submit.prevent="submitLeave">
        <div class="space-y-4">
          <div>
            <label class="label required">Leave Type</label>
            <select v-model="leaveForm.leaveType" class="input" required>
              <option value="">Select Type</option>
              <option value="casual">Casual Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="earned">Earned Leave</option>
              <option value="unpaid">Unpaid Leave</option>
            </select>
          </div>
          
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="label required">Start Date</label>
              <input 
                v-model="leaveForm.startDate" 
                type="date" 
                class="input"
                :min="minLeaveDate"
                required
              />
            </div>
            <div>
              <label class="label required">End Date</label>
              <input 
                v-model="leaveForm.endDate" 
                type="date" 
                class="input"
                :min="leaveForm.startDate || minLeaveDate"
                required
              />
            </div>
          </div>
          
          <div>
            <label class="label required">Reason</label>
            <textarea 
              v-model="leaveForm.reason"
              rows="4"
              class="input"
              placeholder="Please provide the reason for your leave..."
              required
            ></textarea>
          </div>
          
          <div v-if="leaveDays > 0" class="p-3 bg-blue-50 rounded-lg">
            <p class="text-sm text-blue-800">
              Total Days: <span class="font-medium">{{ leaveDays }}</span>
            </p>
          </div>
        </div>
        
        <div class="mt-6 flex justify-end space-x-3">
          <button type="button" @click="showLeaveModal = false" class="btn-secondary">
            Cancel
          </button>
          <button type="submit" class="btn-primary">
            Submit Application
          </button>
        </div>
      </form>
    </Modal>

    <!-- Leave Details Modal -->
    <Modal v-model="showDetailsModal" :title="selectedLeave ? 'Leave Details' : ''" size="lg">
      <div v-if="selectedLeave" class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <p class="text-sm text-gray-600">Staff Member</p>
            <p class="font-medium">{{ selectedLeave.staff.user.name }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Leave Type</p>
            <p class="font-medium capitalize">{{ selectedLeave.leaveType }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Start Date</p>
            <p class="font-medium">{{ formatDate(selectedLeave.startDate) }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">End Date</p>
            <p class="font-medium">{{ formatDate(selectedLeave.endDate) }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Total Days</p>
            <p class="font-medium">{{ calculateDays(selectedLeave.startDate, selectedLeave.endDate) }}</p>
          </div>
          <div>
            <p class="text-sm text-gray-600">Status</p>
            <span :class="getStatusBadge(selectedLeave.status)">
              {{ formatStatus(selectedLeave.status) }}
            </span>
          </div>
        </div>
        
        <div>
          <p class="text-sm text-gray-600 mb-1">Reason</p>
          <p class="p-3 bg-gray-50 rounded">{{ selectedLeave.reason }}</p>
        </div>
        
        <div v-if="selectedLeave.approverNotes">
          <p class="text-sm text-gray-600 mb-1">Approver Notes</p>
          <p class="p-3 bg-gray-50 rounded">{{ selectedLeave.approverNotes }}</p>
        </div>
        
        <div v-if="selectedLeave.approvedDate" class="text-sm text-gray-600">
          <p>
            {{ selectedLeave.status === 'approved' ? 'Approved' : 'Rejected' }} on 
            {{ formatDate(selectedLeave.approvedDate) }}
          </p>
        </div>
      </div>
      
      <div class="mt-6 flex justify-end">
        <button @click="showDetailsModal = false" class="btn-secondary">
          Close
        </button>
      </div>
    </Modal>

    <!-- Approve/Reject Modal -->
    <Modal v-model="showApprovalModal" :title="approvalAction === 'approve' ? 'Approve Leave' : 'Reject Leave'" size="md">
      <div v-if="selectedLeave" class="space-y-4">
        <p>
          Are you sure you want to {{ approvalAction }} this leave request from 
          <span class="font-medium">{{ selectedLeave.staff.user.name }}</span>?
        </p>
        
        <div>
          <label class="label">Notes (Optional)</label>
          <textarea 
            v-model="approverNotes"
            rows="3"
            class="input"
            placeholder="Add any notes..."
          ></textarea>
        </div>
      </div>
      
      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showApprovalModal = false" class="btn-secondary">
          Cancel
        </button>
        <button 
          @click="confirmApproval"
          :class="approvalAction === 'approve' ? 'btn-success' : 'btn-danger'"
        >
          {{ approvalAction === 'approve' ? 'Approve' : 'Reject' }}
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { useAuthStore } from '~/stores/auth'
import { formatDate } from '~/utils/date'

const { $api } = useApi()
const { showSuccess, showError, confirm } = useToast()
const authStore = useAuthStore()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Leaves', to: '/leaves' }
]

const loading = ref(false)
const leaves = ref([])
const staffList = ref([])
const leaveBalance = ref(null)
const pagination = ref({
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0
})

const filters = ref({
  status: '',
  leaveType: '',
  staffId: ''
})

const showLeaveModal = ref(false)
const showDetailsModal = ref(false)
const showApprovalModal = ref(false)
const selectedLeave = ref(null)
const approvalAction = ref('')
const approverNotes = ref('')

const leaveForm = ref({
  leaveType: '',
  startDate: '',
  endDate: '',
  reason: ''
})

const currentYear = computed(() => new Date().getFullYear())
const minLeaveDate = computed(() => new Date().toISOString().split('T')[0])

const userRole = computed(() => authStore.user?.role)
const canApplyLeave = computed(() => ['TEACHER', 'STAFF', 'ADMIN'].includes(userRole.value))
const canApproveLeave = computed(() => authStore.hasPermission('leave.approve'))
const canViewAllLeaves = computed(() => authStore.hasPermission('leave.view_all'))

const leaveDays = computed(() => {
  if (!leaveForm.value.startDate || !leaveForm.value.endDate) return 0
  return calculateDays(leaveForm.value.startDate, leaveForm.value.endDate)
})

const fetchLeaves = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.value.page,
      limit: pagination.value.limit,
      ...filters.value
    }
    
    const response = await $api.get('/api/leaves', { params })
    leaves.value = response.data.data
    pagination.value = response.data.pagination
  } catch (error) {
    showError('Failed to load leave requests')
  } finally {
    loading.value = false
  }
}

const fetchLeaveBalance = async () => {
  try {
    // Get current user's staff profile
    const response = await $api.get('/api/users/me')
    if (response.data.staffProfile) {
      const balanceResponse = await $api.get(`/api/leaves/balance/${response.data.staffProfile.id}`)
      leaveBalance.value = balanceResponse.data.balance
    }
  } catch (error) {
    console.error('Failed to fetch leave balance:', error)
  }
}

const fetchStaffList = async () => {
  if (!canViewAllLeaves.value) return
  
  try {
    const response = await $api.get('/api/staff', { params: { limit: 100 } })
    staffList.value = response.data.data
  } catch (error) {
    console.error('Failed to fetch staff list:', error)
  }
}

const changePage = (page) => {
  pagination.value.page = page
  fetchLeaves()
}

const resetFilters = () => {
  filters.value = {
    status: '',
    leaveType: '',
    staffId: ''
  }
  pagination.value.page = 1
  fetchLeaves()
}

const calculateDays = (startDate, endDate) => {
  const start = new Date(startDate)
  const end = new Date(endDate)
  const diffTime = Math.abs(end - start)
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
  return diffDays
}

const formatStatus = (status) => {
  return status.charAt(0).toUpperCase() + status.slice(1)
}

const getStatusBadge = (status) => {
  const badges = {
    pending: 'badge badge-yellow',
    approved: 'badge badge-green',
    rejected: 'badge badge-red'
  }
  return badges[status] || 'badge badge-gray'
}

const isOwnLeave = (leave) => {
  // Check if the leave belongs to the current user
  return leave.staff.userId === authStore.user?.id
}

const viewDetails = (leave) => {
  selectedLeave.value = leave
  showDetailsModal.value = true
}

const submitLeave = async () => {
  try {
    await $api.post('/api/leaves', leaveForm.value)
    showSuccess('Leave application submitted successfully')
    showLeaveModal.value = false
    leaveForm.value = {
      leaveType: '',
      startDate: '',
      endDate: '',
      reason: ''
    }
    fetchLeaves()
    fetchLeaveBalance()
  } catch (error) {
    showError('Failed to submit leave application')
  }
}

const approveLeave = (leave) => {
  selectedLeave.value = leave
  approvalAction.value = 'approve'
  approverNotes.value = ''
  showApprovalModal.value = true
}

const rejectLeave = (leave) => {
  selectedLeave.value = leave
  approvalAction.value = 'reject'
  approverNotes.value = ''
  showApprovalModal.value = true
}

const confirmApproval = async () => {
  try {
    await $api.put(`/api/leaves/${selectedLeave.value.id}/status`, {
      status: approvalAction.value === 'approve' ? 'approved' : 'rejected',
      approverNotes: approverNotes.value
    })
    
    showSuccess(`Leave ${approvalAction.value}d successfully`)
    showApprovalModal.value = false
    fetchLeaves()
  } catch (error) {
    showError(`Failed to ${approvalAction.value} leave`)
  }
}

const cancelLeave = async (leave) => {
  const confirmed = await confirm(
    'Cancel Leave',
    'Are you sure you want to cancel this leave request?'
  )
  
  if (confirmed) {
    try {
      await $api.delete(`/api/leaves/${leave.id}`)
      showSuccess('Leave request cancelled')
      fetchLeaves()
    } catch (error) {
      showError('Failed to cancel leave request')
    }
  }
}

onMounted(() => {
  fetchLeaves()
  fetchLeaveBalance()
  fetchStaffList()
})
</script>