<template>
  <div>
    <PageHeader title="Fee Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-2">
          <NuxtLink to="/fees/collect">
            <button class="btn-primary">
              <Icon name="mdi:currency-inr" class="mr-2" />
              Collect Fees
            </button>
          </NuxtLink>
          <button @click="$router.push('/fees/structure')" class="btn-secondary">
            <Icon name="mdi:cog" class="mr-2" />
            Fee Structure
          </button>
        </div>
      </template>
    </PageHeader>

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Total Collection</p>
              <p class="text-2xl font-bold">₹{{ formatCurrency(summary.totalCollection) }}</p>
              <p class="text-xs text-gray-500">This Month</p>
            </div>
            <Icon name="mdi:cash-multiple" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Pending Fees</p>
              <p class="text-2xl font-bold text-red-600">₹{{ formatCurrency(summary.pendingFees) }}</p>
              <p class="text-xs text-gray-500">Total Outstanding</p>
            </div>
            <Icon name="mdi:clock-alert" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Today's Collection</p>
              <p class="text-2xl font-bold">₹{{ formatCurrency(summary.todayCollection) }}</p>
              <p class="text-xs text-gray-500">{{ summary.todayCount }} Payments</p>
            </div>
            <Icon name="mdi:calendar-today" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Overdue</p>
              <p class="text-2xl font-bold text-orange-600">{{ summary.overdueCount }}</p>
              <p class="text-xs text-gray-500">Students</p>
            </div>
            <Icon name="mdi:alert-circle" class="text-3xl text-orange-500" />
          </div>
        </div>
      </div>
    </div>

    <!-- Recent Payments -->
    <div class="card">
      <div class="card-header flex justify-between items-center">
        <h3 class="text-lg font-semibold">Recent Payments</h3>
        <div class="flex space-x-2">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search by student, receipt..."
            class="input input-sm w-64"
            @input="debouncedSearch"
          />
          <select v-model="filters.paymentMethod" @change="fetchPayments" class="input input-sm">
            <option value="">All Methods</option>
            <option value="cash">Cash</option>
            <option value="cheque">Cheque</option>
            <option value="online">Online</option>
            <option value="card">Card</option>
          </select>
          <button @click="exportPayments" class="btn-sm btn-secondary">
            <Icon name="mdi:download" class="mr-1" />
            Export
          </button>
        </div>
      </div>
      
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Receipt #
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Student
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Class
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Amount
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Payment Method
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Date
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Collected By
              </th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Actions
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="payment in payments" :key="payment.id" class="hover:bg-gray-50">
              <td class="px-4 py-3 text-sm font-medium">
                {{ payment.receiptNumber }}
              </td>
              <td class="px-4 py-3">
                <div class="text-sm">
                  <div class="font-medium text-gray-900">{{ payment.student.user.name }}</div>
                  <div class="text-gray-500">{{ payment.student.user.phone }}</div>
                </div>
              </td>
              <td class="px-4 py-3 text-sm">
                {{ payment.student.class.name }}{{ payment.student.class.section ? ` - ${payment.student.class.section}` : '' }}
              </td>
              <td class="px-4 py-3 text-sm font-medium">
                ₹{{ formatCurrency(payment.amount) }}
              </td>
              <td class="px-4 py-3">
                <span :class="getPaymentMethodBadge(payment.paymentMethod)">
                  {{ formatPaymentMethod(payment.paymentMethod) }}
                </span>
              </td>
              <td class="px-4 py-3 text-sm">
                {{ formatDate(payment.paymentDate) }}
              </td>
              <td class="px-4 py-3 text-sm">
                {{ payment.collectedBy.name }}
              </td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <button 
                    @click="viewReceipt(payment)"
                    class="text-blue-600 hover:text-blue-800"
                    title="View Receipt"
                  >
                    <Icon name="mdi:receipt" />
                  </button>
                  <button 
                    @click="printReceipt(payment)"
                    class="text-gray-600 hover:text-gray-800"
                    title="Print"
                  >
                    <Icon name="mdi:printer" />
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
    </div>

    <!-- Quick Actions -->
    <div class="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="card cursor-pointer hover:shadow-md transition-shadow" @click="$router.push('/fees/pending')">
        <div class="card-body">
          <div class="flex items-center">
            <Icon name="mdi:alert-circle" class="text-3xl text-orange-500 mr-4" />
            <div>
              <h4 class="font-medium">Pending Fees</h4>
              <p class="text-sm text-gray-600">View students with pending fees</p>
            </div>
          </div>
        </div>
      </div>
      <div class="card cursor-pointer hover:shadow-md transition-shadow" @click="$router.push('/fees/reports')">
        <div class="card-body">
          <div class="flex items-center">
            <Icon name="mdi:chart-bar" class="text-3xl text-blue-500 mr-4" />
            <div>
              <h4 class="font-medium">Fee Reports</h4>
              <p class="text-sm text-gray-600">Detailed collection reports</p>
            </div>
          </div>
        </div>
      </div>
      <div class="card cursor-pointer hover:shadow-md transition-shadow" @click="showReminderModal = true">
        <div class="card-body">
          <div class="flex items-center">
            <Icon name="mdi:bell-ring" class="text-3xl text-purple-500 mr-4" />
            <div>
              <h4 class="font-medium">Send Reminders</h4>
              <p class="text-sm text-gray-600">Send fee reminders to parents</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Fee Reminder Modal -->
    <Modal v-model="showReminderModal" title="Send Fee Reminders" size="lg">
      <div class="space-y-4">
        <div>
          <label class="label">Select Students</label>
          <div class="space-y-2">
            <label class="flex items-center">
              <input type="radio" v-model="reminderType" value="all-pending" class="mr-2" />
              <span>All students with pending fees</span>
            </label>
            <label class="flex items-center">
              <input type="radio" v-model="reminderType" value="overdue" class="mr-2" />
              <span>Only overdue payments</span>
            </label>
            <label class="flex items-center">
              <input type="radio" v-model="reminderType" value="selected" class="mr-2" />
              <span>Selected students</span>
            </label>
          </div>
        </div>
        
        <div>
          <label class="label">Reminder Channel</label>
          <select v-model="reminderChannel" class="input">
            <option value="sms">SMS</option>
            <option value="email">Email</option>
            <option value="notification">In-app Notification</option>
            <option value="all">All Channels</option>
          </select>
        </div>
        
        <div>
          <label class="label">Message Template</label>
          <textarea 
            v-model="reminderMessage"
            rows="4"
            class="input"
            placeholder="Dear Parent, this is a reminder that fee payment for {name} is pending..."
          ></textarea>
          <p class="text-xs text-gray-500 mt-1">
            Available variables: {name}, {amount}, {due_date}
          </p>
        </div>
      </div>
      
      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showReminderModal = false" class="btn-secondary">
          Cancel
        </button>
        <button @click="sendReminders" class="btn-primary">
          Send Reminders
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import { debounce } from '~/utils/helpers'

const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Fees', to: '/fees' }
]

const loading = ref(false)
const payments = ref([])
const pagination = ref({
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0
})

const searchQuery = ref('')
const filters = ref({
  paymentMethod: ''
})

const summary = ref({
  totalCollection: 0,
  pendingFees: 0,
  todayCollection: 0,
  todayCount: 0,
  overdueCount: 0
})

const showReminderModal = ref(false)
const reminderType = ref('all-pending')
const reminderChannel = ref('sms')
const reminderMessage = ref('Dear Parent, this is a reminder that the fee payment for {name} amounting to ₹{amount} is pending. Please make the payment at the earliest. Thank you.')

const debouncedSearch = debounce(() => {
  pagination.value.page = 1
  fetchPayments()
}, 300)

const fetchPayments = async () => {
  loading.value = true
  try {
    // Fetch recent payments
    const response = await $api.get('/api/fees/payments', {
      params: {
        page: pagination.value.page,
        limit: pagination.value.limit,
        search: searchQuery.value,
        ...filters.value
      }
    })
    
    payments.value = response.data.data || []
    pagination.value = response.data.pagination || {
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0
    }
    
    // Fetch summary (would come from a separate endpoint)
    fetchSummary()
  } catch (error) {
    showError('Failed to load payments')
  } finally {
    loading.value = false
  }
}

const fetchSummary = async () => {
  try {
    const today = new Date()
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
    
    const response = await $api.get('/api/fees/reports/collection', {
      params: {
        startDate: startOfMonth.toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0]
      }
    })
    
    if (response.data.summary) {
      summary.value.totalCollection = response.data.summary.totalAmount || 0
      
      // Calculate today's collection
      const todayPayments = response.data.payments.filter(p => 
        new Date(p.paymentDate).toDateString() === today.toDateString()
      )
      summary.value.todayCollection = todayPayments.reduce((sum, p) => sum + p.amount, 0)
      summary.value.todayCount = todayPayments.length
    }
    
    // Mock data for demo
    summary.value.pendingFees = 250000
    summary.value.overdueCount = 15
  } catch (error) {
    console.error('Failed to fetch summary:', error)
  }
}

const changePage = (page) => {
  pagination.value.page = page
  fetchPayments()
}

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN').format(amount)
}

const formatPaymentMethod = (method) => {
  const methods = {
    cash: 'Cash',
    cheque: 'Cheque',
    online: 'Online',
    card: 'Card'
  }
  return methods[method] || method
}

const getPaymentMethodBadge = (method) => {
  const badges = {
    cash: 'badge badge-green',
    cheque: 'badge badge-blue',
    online: 'badge badge-purple',
    card: 'badge badge-gray'
  }
  return badges[method] || 'badge badge-gray'
}

const viewReceipt = (payment) => {
  router.push(`/fees/receipts/${payment.id}`)
}

const printReceipt = async (payment) => {
  try {
    const response = await $api.get(`/api/fees/payments/${payment.id}/receipt`)
    // Handle receipt printing
    window.print()
  } catch (error) {
    showError('Failed to load receipt')
  }
}

const exportPayments = () => {
  // Export logic
  showSuccess('Export started')
}

const sendReminders = async () => {
  try {
    let studentIds = []
    
    // Get student IDs based on reminder type
    if (reminderType.value === 'all-pending') {
      // Fetch all students with pending fees
      const response = await $api.get('/api/fees/pending-students')
      studentIds = response.data.map(s => s.id)
    } else if (reminderType.value === 'overdue') {
      // Fetch overdue students
      const response = await $api.get('/api/fees/overdue-students')
      studentIds = response.data.map(s => s.id)
    }
    
    if (studentIds.length === 0) {
      showError('No students selected')
      return
    }
    
    await $api.post('/api/fees/reminders', {
      studentIds,
      type: reminderChannel.value,
      channel: 'parent',
      message: reminderMessage.value
    })
    
    showSuccess('Fee reminders sent successfully')
    showReminderModal.value = false
  } catch (error) {
    showError('Failed to send reminders')
  }
}

onMounted(() => {
  fetchPayments()
})
</script>