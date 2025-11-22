<template>
  <div>
    <PageHeader title="Payment History" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <select v-model="selectedChildId" class="input">
            <option value="">All Children</option>
            <option v-for="child in children" :key="child.studentId" :value="child.studentId">
              {{ child.student.user.name }}
            </option>
          </select>
          <input 
            v-model="searchQuery"
            type="text"
            placeholder="Search by receipt no..."
            class="input"
          />
          <button @click="exportPayments" class="btn-secondary">
            <Icon name="mdi:download" class="mr-2" />
            Export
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
              <p class="text-sm text-gray-600">Total Payments</p>
              <p class="text-2xl font-bold">{{ paymentSummary.count }}</p>
            </div>
            <Icon name="mdi:receipt" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Total Amount Paid</p>
              <p class="text-xl font-bold">₹{{ formatCurrency(paymentSummary.totalAmount) }}</p>
            </div>
            <Icon name="mdi:currency-inr" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">This Month</p>
              <p class="text-xl font-bold">₹{{ formatCurrency(paymentSummary.thisMonth) }}</p>
            </div>
            <Icon name="mdi:calendar-month" class="text-3xl text-purple-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Last Payment</p>
              <p class="text-lg font-bold">{{ formatDate(paymentSummary.lastPaymentDate) }}</p>
            </div>
            <Icon name="mdi:clock-outline" class="text-3xl text-orange-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Payment History -->
      <div class="lg:col-span-2">
        <div class="card">
          <div class="card-header flex justify-between items-center">
            <h3 class="text-lg font-semibold">Payment Transactions</h3>
            <div class="flex items-center space-x-2">
              <input 
                v-model="dateRange.from"
                type="date"
                class="input input-sm"
              />
              <span>to</span>
              <input 
                v-model="dateRange.to"
                type="date"
                class="input input-sm"
              />
              <button @click="applyDateFilter" class="btn-primary btn-sm">
                Apply
              </button>
            </div>
          </div>
          <div class="card-body">
            <div v-if="loading" class="text-center py-8">
              <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
            </div>
            
            <div v-else-if="filteredPayments.length > 0" class="space-y-4">
              <div 
                v-for="payment in filteredPayments" 
                :key="payment.id"
                class="border rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div class="flex justify-between items-start mb-3">
                  <div>
                    <div class="flex items-center space-x-2">
                      <h4 class="font-medium">Receipt #{{ payment.receiptNumber }}</h4>
                      <span :class="getPaymentStatusClass(payment.status)">
                        {{ payment.status }}
                      </span>
                    </div>
                    <p class="text-sm text-gray-600 mt-1">
                      {{ payment.studentName }} • {{ payment.className }}
                    </p>
                  </div>
                  <div class="text-right">
                    <p class="text-lg font-bold">₹{{ formatCurrency(payment.amount) }}</p>
                    <p class="text-sm text-gray-500">{{ formatDate(payment.paymentDate) }}</p>
                  </div>
                </div>

                <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div>
                    <p class="text-gray-500">Payment Method</p>
                    <p class="font-medium">{{ payment.paymentMethod }}</p>
                  </div>
                  <div>
                    <p class="text-gray-500">Transaction ID</p>
                    <p class="font-medium font-mono text-xs">{{ payment.transactionId }}</p>
                  </div>
                  <div>
                    <p class="text-gray-500">Fee Type</p>
                    <p class="font-medium">{{ payment.feeCategory }}</p>
                  </div>
                  <div>
                    <p class="text-gray-500">Academic Year</p>
                    <p class="font-medium">{{ payment.academicYear }}</p>
                  </div>
                </div>

                <div v-if="payment.breakdown && payment.breakdown.length > 0" class="mt-3 pt-3 border-t">
                  <p class="text-sm font-medium mb-2">Fee Breakdown:</p>
                  <div class="grid grid-cols-2 gap-2 text-sm">
                    <div v-for="item in payment.breakdown" :key="item.id" class="flex justify-between">
                      <span class="text-gray-600">{{ item.name }}:</span>
                      <span>₹{{ formatCurrency(item.amount) }}</span>
                    </div>
                  </div>
                </div>

                <div class="mt-3 flex justify-between items-center">
                  <div class="flex space-x-2">
                    <button @click="downloadReceipt(payment)" class="btn-secondary btn-sm">
                      <Icon name="mdi:download" class="mr-1" />
                      Download
                    </button>
                    <button @click="printReceipt(payment)" class="btn-secondary btn-sm">
                      <Icon name="mdi:printer" class="mr-1" />
                      Print
                    </button>
                    <button @click="emailReceipt(payment)" class="btn-secondary btn-sm">
                      <Icon name="mdi:email" class="mr-1" />
                      Email
                    </button>
                  </div>
                  <button @click="viewDetails(payment)" class="text-blue-600 hover:text-blue-800 text-sm">
                    View Details →
                  </button>
                </div>
              </div>
            </div>
            
            <div v-else class="text-center py-12">
              <Icon name="mdi:receipt-text-outline" class="text-6xl text-gray-400 mb-4" />
              <p class="text-gray-600">No payment records found</p>
            </div>

            <!-- Pagination -->
            <div v-if="totalPages > 1" class="mt-6 flex justify-center">
              <nav class="flex space-x-2">
                <button 
                  @click="currentPage = currentPage - 1" 
                  :disabled="currentPage === 1"
                  class="btn-secondary btn-sm"
                >
                  Previous
                </button>
                <span class="px-4 py-2">
                  Page {{ currentPage }} of {{ totalPages }}
                </span>
                <button 
                  @click="currentPage = currentPage + 1" 
                  :disabled="currentPage === totalPages"
                  class="btn-secondary btn-sm"
                >
                  Next
                </button>
              </nav>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Payment Methods Used -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Payment Methods</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="method in paymentMethods" :key="method.name" class="flex justify-between items-center">
                <div class="flex items-center space-x-2">
                  <Icon :name="method.icon" class="text-xl" :class="method.color" />
                  <span class="text-sm">{{ method.name }}</span>
                </div>
                <div class="text-right">
                  <p class="font-medium">{{ method.count }}</p>
                  <p class="text-xs text-gray-500">₹{{ formatCurrency(method.amount) }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Monthly Statistics -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Monthly Breakdown</h3>
          </div>
          <div class="card-body">
            <div class="h-48 flex items-center justify-center">
              <canvas ref="monthlyChart"></canvas>
            </div>
            <div class="mt-4 space-y-2">
              <div v-for="month in recentMonths" :key="month.name" class="flex justify-between text-sm">
                <span>{{ month.name }}</span>
                <span class="font-medium">₹{{ formatCurrency(month.amount) }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick Filters -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Quick Filters</h3>
          </div>
          <div class="card-body space-y-2">
            <button 
              v-for="filter in quickFilters" 
              :key="filter.id"
              @click="applyQuickFilter(filter)"
              class="w-full text-left px-3 py-2 rounded hover:bg-gray-100 transition-colors flex justify-between items-center"
            >
              <span class="text-sm">{{ filter.label }}</span>
              <Icon name="mdi:chevron-right" class="text-gray-400" />
            </button>
          </div>
        </div>

        <!-- Download Options -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Reports</h3>
          </div>
          <div class="card-body space-y-3">
            <button @click="downloadStatement('pdf')" class="btn-secondary w-full">
              <Icon name="mdi:file-pdf-box" class="mr-2" />
              Download PDF Statement
            </button>
            <button @click="downloadStatement('excel')" class="btn-secondary w-full">
              <Icon name="mdi:microsoft-excel" class="mr-2" />
              Download Excel Report
            </button>
            <button @click="requestTaxCertificate" class="btn-secondary w-full">
              <Icon name="mdi:certificate" class="mr-2" />
              Request Tax Certificate
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Receipt Preview Modal -->
    <Modal v-model="showReceiptModal" title="Payment Receipt" size="lg">
      <div v-if="selectedPayment" class="space-y-4">
        <div class="text-center border-b pb-4">
          <h2 class="text-xl font-bold">{{ schoolInfo.name }}</h2>
          <p class="text-sm text-gray-600">{{ schoolInfo.address }}</p>
          <p class="text-sm text-gray-600">Phone: {{ schoolInfo.phone }} | Email: {{ schoolInfo.email }}</p>
        </div>

        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p class="text-gray-600">Receipt Number:</p>
            <p class="font-medium">{{ selectedPayment.receiptNumber }}</p>
          </div>
          <div>
            <p class="text-gray-600">Date:</p>
            <p class="font-medium">{{ formatDate(selectedPayment.paymentDate) }}</p>
          </div>
          <div>
            <p class="text-gray-600">Student Name:</p>
            <p class="font-medium">{{ selectedPayment.studentName }}</p>
          </div>
          <div>
            <p class="text-gray-600">Class:</p>
            <p class="font-medium">{{ selectedPayment.className }}</p>
          </div>
        </div>

        <table class="w-full text-sm">
          <thead>
            <tr class="border-b">
              <th class="text-left py-2">Description</th>
              <th class="text-right py-2">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in selectedPayment.breakdown" :key="item.id" class="border-b">
              <td class="py-2">{{ item.name }}</td>
              <td class="text-right py-2">₹{{ formatCurrency(item.amount) }}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th class="text-left py-2">Total</th>
              <th class="text-right py-2">₹{{ formatCurrency(selectedPayment.amount) }}</th>
            </tr>
          </tfoot>
        </table>

        <div class="text-sm">
          <p class="text-gray-600">Payment Method: {{ selectedPayment.paymentMethod }}</p>
          <p class="text-gray-600">Transaction ID: {{ selectedPayment.transactionId }}</p>
        </div>

        <div class="text-center text-xs text-gray-500 pt-4 border-t">
          This is a computer generated receipt and does not require a signature.
        </div>
      </div>

      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showReceiptModal = false" class="btn-secondary">
          Close
        </button>
        <button @click="printReceipt(selectedPayment)" class="btn-primary">
          <Icon name="mdi:printer" class="mr-2" />
          Print Receipt
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import Chart from 'chart.js/auto'

const route = useRoute()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Parent Portal', to: '/parent/dashboard' },
  { label: 'Payment History', to: '/parent/payments' }
]

const loading = ref(false)
const children = ref([])
const selectedChildId = ref('')
const searchQuery = ref('')
const payments = ref([])
const currentPage = ref(1)
const totalPages = ref(1)
const monthlyChart = ref(null)
let chartInstance = null

const dateRange = ref({
  from: '',
  to: ''
})

const showReceiptModal = ref(false)
const selectedPayment = ref(null)

const paymentSummary = ref({
  count: 0,
  totalAmount: 0,
  thisMonth: 0,
  lastPaymentDate: null
})

const paymentMethods = ref([
  { name: 'Credit Card', icon: 'mdi:credit-card', color: 'text-blue-500', count: 0, amount: 0 },
  { name: 'Debit Card', icon: 'mdi:credit-card', color: 'text-green-500', count: 0, amount: 0 },
  { name: 'Net Banking', icon: 'mdi:bank', color: 'text-purple-500', count: 0, amount: 0 },
  { name: 'UPI', icon: 'mdi:cellphone', color: 'text-orange-500', count: 0, amount: 0 }
])

const recentMonths = ref([])

const quickFilters = [
  { id: 'thisMonth', label: 'This Month' },
  { id: 'lastMonth', label: 'Last Month' },
  { id: 'thisQuarter', label: 'This Quarter' },
  { id: 'thisYear', label: 'This Year' },
  { id: 'lastYear', label: 'Last Year' }
]

const schoolInfo = {
  name: 'Smart School',
  address: '123 Education Street, Knowledge City',
  phone: '+91 1234567890',
  email: 'info@smartschool.edu'
}

// Filtered payments
const filteredPayments = computed(() => {
  return payments.value.filter(payment => {
    const matchesChild = !selectedChildId.value || payment.studentId === selectedChildId.value
    const matchesSearch = !searchQuery.value || payment.receiptNumber.toLowerCase().includes(searchQuery.value.toLowerCase())
    return matchesChild && matchesSearch
  })
})

// Format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN').format(amount || 0)
}

// Fetch children
const fetchChildren = async () => {
  try {
    const response = await $api.get('/api/parent/children')
    children.value = response.data
  } catch (error) {
    showError('Failed to load children data')
  }
}

// Fetch payments
const fetchPayments = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      limit: 10
    }
    
    if (selectedChildId.value) {
      params.studentId = selectedChildId.value
    }
    
    if (dateRange.value.from && dateRange.value.to) {
      params.fromDate = dateRange.value.from
      params.toDate = dateRange.value.to
    }
    
    const response = await $api.get('/api/parent/payments', { params })
    payments.value = response.data.payments
    totalPages.value = response.data.totalPages
    paymentSummary.value = response.data.summary
    paymentMethods.value = response.data.paymentMethods
    recentMonths.value = response.data.monthlyData
    
    await nextTick()
    updateMonthlyChart()
  } catch (error) {
    showError('Failed to load payment history')
  } finally {
    loading.value = false
  }
}

// Update monthly chart
const updateMonthlyChart = () => {
  if (!monthlyChart.value) return
  
  if (chartInstance) {
    chartInstance.destroy()
  }
  
  chartInstance = new Chart(monthlyChart.value, {
    type: 'bar',
    data: {
      labels: recentMonths.value.map(m => m.name),
      datasets: [{
        label: 'Amount Paid',
        data: recentMonths.value.map(m => m.amount),
        backgroundColor: '#3B82F6'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: (value) => '₹' + formatCurrency(value)
          }
        }
      }
    }
  })
}

// Get payment status class
const getPaymentStatusClass = (status) => {
  const classes = {
    success: 'badge badge-green',
    pending: 'badge badge-yellow',
    failed: 'badge badge-red',
    refunded: 'badge badge-gray'
  }
  return classes[status] || 'badge badge-gray'
}

// Apply date filter
const applyDateFilter = () => {
  currentPage.value = 1
  fetchPayments()
}

// Apply quick filter
const applyQuickFilter = (filter) => {
  const today = new Date()
  
  switch (filter.id) {
    case 'thisMonth':
      dateRange.value.from = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0]
      dateRange.value.to = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0]
      break
    case 'lastMonth':
      dateRange.value.from = new Date(today.getFullYear(), today.getMonth() - 1, 1).toISOString().split('T')[0]
      dateRange.value.to = new Date(today.getFullYear(), today.getMonth(), 0).toISOString().split('T')[0]
      break
    case 'thisQuarter':
      const quarter = Math.floor(today.getMonth() / 3)
      dateRange.value.from = new Date(today.getFullYear(), quarter * 3, 1).toISOString().split('T')[0]
      dateRange.value.to = new Date(today.getFullYear(), (quarter + 1) * 3, 0).toISOString().split('T')[0]
      break
    case 'thisYear':
      dateRange.value.from = new Date(today.getFullYear(), 0, 1).toISOString().split('T')[0]
      dateRange.value.to = new Date(today.getFullYear(), 11, 31).toISOString().split('T')[0]
      break
    case 'lastYear':
      dateRange.value.from = new Date(today.getFullYear() - 1, 0, 1).toISOString().split('T')[0]
      dateRange.value.to = new Date(today.getFullYear() - 1, 11, 31).toISOString().split('T')[0]
      break
  }
  
  applyDateFilter()
}

// View payment details
const viewDetails = (payment) => {
  selectedPayment.value = payment
  showReceiptModal.value = true
}

// Download receipt
const downloadReceipt = async (payment) => {
  try {
    const response = await $api.get(`/api/parent/payments/${payment.id}/receipt`, {
      responseType: 'blob'
    })
    
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `receipt-${payment.receiptNumber}.pdf`)
    document.body.appendChild(link)
    link.click()
    link.remove()
    
    showSuccess('Receipt downloaded successfully')
  } catch (error) {
    showError('Failed to download receipt')
  }
}

// Print receipt
const printReceipt = (payment) => {
  window.print()
}

// Email receipt
const emailReceipt = async (payment) => {
  try {
    await $api.post(`/api/parent/payments/${payment.id}/email`)
    showSuccess('Receipt sent to your registered email')
  } catch (error) {
    showError('Failed to email receipt')
  }
}

// Export payments
const exportPayments = () => {
  downloadStatement('excel')
}

// Download statement
const downloadStatement = async (format) => {
  try {
    const response = await $api.get('/api/parent/payments/statement', {
      params: { format },
      responseType: 'blob'
    })
    
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `payment-statement.${format}`)
    document.body.appendChild(link)
    link.click()
    link.remove()
    
    showSuccess('Statement downloaded successfully')
  } catch (error) {
    showError('Failed to download statement')
  }
}

// Request tax certificate
const requestTaxCertificate = async () => {
  try {
    await $api.post('/api/parent/payments/tax-certificate/request')
    showSuccess('Tax certificate request submitted')
  } catch (error) {
    showError('Failed to request tax certificate')
  }
}

// Watch for page changes
watch(currentPage, () => {
  fetchPayments()
})

// Check for receipt ID in query
onMounted(() => {
  fetchChildren()
  fetchPayments()
  
  if (route.query.receiptId) {
    // Load specific receipt
    console.log('Loading receipt:', route.query.receiptId)
  }
})
</script>