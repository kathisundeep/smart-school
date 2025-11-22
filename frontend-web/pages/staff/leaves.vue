<template>
  <div>
    <PageHeader title="Leave Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <button @click="showApplyModal = true" class="btn-primary">
          <Icon name="mdi:plus" class="mr-2" />
          Apply Leave
        </button>
      </template>
    </PageHeader>

    <!-- Leave Balance Cards -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Annual Leave</p>
              <p class="text-2xl font-bold">{{ leaveBalance.annual }}/20</p>
            </div>
            <Icon name="mdi:calendar-account" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Sick Leave</p>
              <p class="text-2xl font-bold">{{ leaveBalance.sick }}/15</p>
            </div>
            <Icon name="mdi:medical-bag" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Casual Leave</p>
              <p class="text-2xl font-bold">{{ leaveBalance.casual }}/10</p>
            </div>
            <Icon name="mdi:calendar-clock" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>
    </div>

    <!-- Leave Applications -->
    <div class="card">
      <div class="card-header">
        <h3 class="text-lg font-semibold">Leave Applications</h3>
      </div>
      <div class="card-body">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>From Date</th>
                <th>To Date</th>
                <th>Days</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="leave in leaveApplications" :key="leave.id">
                <td>{{ leave.type }}</td>
                <td>{{ formatDate(leave.fromDate) }}</td>
                <td>{{ formatDate(leave.toDate) }}</td>
                <td>{{ leave.days }}</td>
                <td class="max-w-xs truncate">{{ leave.reason }}</td>
                <td>
                  <span :class="getLeaveStatusClass(leave.status)">{{ leave.status }}</span>
                </td>
                <td>
                  <button v-if="leave.status === 'pending'" @click="cancelLeave(leave)" class="btn-secondary btn-sm">
                    Cancel
                  </button>
                  <button @click="viewLeave(leave)" class="btn-secondary btn-sm ml-2">
                    View
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Apply Leave Modal -->
    <Modal v-model="showApplyModal" title="Apply for Leave" size="lg">
      <div class="space-y-4">
        <div>
          <label class="label required">Leave Type</label>
          <select v-model="leaveForm.type" class="input" required>
            <option value="annual">Annual Leave</option>
            <option value="sick">Sick Leave</option>
            <option value="casual">Casual Leave</option>
            <option value="maternity">Maternity Leave</option>
            <option value="emergency">Emergency Leave</option>
          </select>
        </div>
        
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="label required">From Date</label>
            <input v-model="leaveForm.fromDate" type="date" class="input" required />
          </div>
          <div>
            <label class="label required">To Date</label>
            <input v-model="leaveForm.toDate" type="date" class="input" required />
          </div>
        </div>

        <div>
          <label class="label required">Reason</label>
          <textarea v-model="leaveForm.reason" rows="4" class="input" required></textarea>
        </div>

        <div>
          <label class="label">Supporting Document (Optional)</label>
          <input type="file" class="input" accept=".pdf,.jpg,.png" />
        </div>
      </div>

      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showApplyModal = false" class="btn-secondary">Cancel</button>
        <button @click="submitLeave" class="btn-primary">Submit Application</button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const { $api } = useApi()
const { showSuccess } = useToast()

const breadcrumbs = [
  { label: 'Staff Portal', to: '/staff/dashboard' },
  { label: 'Leave Management', to: '/staff/leaves' }
]

const showApplyModal = ref(false)
const leaveApplications = ref([])
const leaveBalance = ref({ annual: 15, sick: 12, casual: 8 })
const leaveForm = ref({
  type: 'annual',
  fromDate: '',
  toDate: '',
  reason: ''
})

const getLeaveStatusClass = (status) => {
  const classes = {
    pending: 'badge badge-yellow',
    approved: 'badge badge-green',
    rejected: 'badge badge-red'
  }
  return classes[status] || 'badge badge-gray'
}

const cancelLeave = (leave) => {
  leave.status = 'cancelled'
  showSuccess('Leave application cancelled')
}

const viewLeave = (leave) => {
  console.log('View leave:', leave)
}

const submitLeave = () => {
  leaveApplications.value.unshift({
    id: Date.now(),
    ...leaveForm.value,
    days: 2, // Calculate days
    status: 'pending',
    appliedDate: new Date().toISOString().split('T')[0]
  })
  
  showSuccess('Leave application submitted')
  showApplyModal.value = false
  leaveForm.value = { type: 'annual', fromDate: '', toDate: '', reason: '' }
}

onMounted(() => {
  leaveApplications.value = [
    {
      id: 1,
      type: 'Annual',
      fromDate: '2024-12-25',
      toDate: '2024-12-26',
      days: 2,
      reason: 'Christmas vacation with family',
      status: 'approved'
    },
    {
      id: 2,
      type: 'Sick',
      fromDate: '2024-12-20',
      toDate: '2024-12-20',
      days: 1,
      reason: 'Fever and cold',
      status: 'approved'
    }
  ]
})
</script>