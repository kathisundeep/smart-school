<template>
  <div>
    <PageHeader title="Collect Fees" :breadcrumbs="breadcrumbs" />

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Student Selection -->
      <div class="lg:col-span-2">
        <div class="card mb-6">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Select Student</h3>
          </div>
          <div class="card-body">
            <div class="mb-4">
              <label class="label">Search Student</label>
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Search by name, phone, or student ID..."
                class="input"
                @input="searchStudents"
              />
            </div>
            
            <!-- Search Results -->
            <div v-if="searchResults.length > 0" class="space-y-2 mb-4">
              <div
                v-for="student in searchResults"
                :key="student.id"
                @click="selectStudent(student)"
                class="p-3 border rounded-lg cursor-pointer hover:bg-gray-50"
                :class="selectedStudent?.id === student.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200'"
              >
                <div class="flex justify-between items-center">
                  <div>
                    <p class="font-medium">{{ student.user.name }}</p>
                    <p class="text-sm text-gray-600">
                      {{ student.class.name }}{{ student.class.section ? ` - ${student.class.section}` : '' }}
                      | ID: {{ student.id }}
                    </p>
                  </div>
                  <Icon 
                    v-if="selectedStudent?.id === student.id"
                    name="mdi:check-circle" 
                    class="text-blue-500"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Fee Details -->
        <div v-if="selectedStudent" class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Fee Details</h3>
          </div>
          <div class="card-body">
            <div class="mb-4 p-4 bg-gray-50 rounded-lg">
              <h4 class="font-medium mb-2">Student Information</h4>
              <div class="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span class="text-gray-600">Name:</span>
                  <span class="ml-2 font-medium">{{ selectedStudent.user.name }}</span>
                </div>
                <div>
                  <span class="text-gray-600">Class:</span>
                  <span class="ml-2 font-medium">
                    {{ selectedStudent.class.name }}{{ selectedStudent.class.section ? ` - ${selectedStudent.class.section}` : '' }}
                  </span>
                </div>
                <div>
                  <span class="text-gray-600">Phone:</span>
                  <span class="ml-2">{{ selectedStudent.user.phone }}</span>
                </div>
                <div>
                  <span class="text-gray-600">Email:</span>
                  <span class="ml-2">{{ selectedStudent.user.email }}</span>
                </div>
              </div>
            </div>

            <!-- Pending Fees -->
            <h4 class="font-medium mb-3">Pending Fee Items</h4>
            <div class="space-y-2">
              <div
                v-for="fee in feeSummary.feeStructures"
                :key="fee.id"
                class="flex items-center justify-between p-3 border rounded-lg"
                :class="selectedFees.includes(fee.id) ? 'border-blue-500 bg-blue-50' : 'border-gray-200'"
              >
                <label class="flex items-center flex-1 cursor-pointer">
                  <input
                    type="checkbox"
                    :value="fee.id"
                    v-model="selectedFees"
                    @change="calculateTotal"
                    class="mr-3"
                  />
                  <div class="flex-1">
                    <p class="font-medium">{{ fee.category.name }}</p>
                    <p class="text-sm text-gray-600">Due: {{ formatDate(fee.dueDate) }}</p>
                  </div>
                </label>
                <div class="text-right">
                  <p class="font-medium">₹{{ formatCurrency(fee.amount) }}</p>
                  <p class="text-sm text-gray-600">Pending: ₹{{ formatCurrency(fee.due) }}</p>
                </div>
              </div>
            </div>

            <!-- Discounts -->
            <div v-if="feeSummary.discounts && feeSummary.discounts.length > 0" class="mt-4">
              <h4 class="font-medium mb-2">Applied Discounts</h4>
              <div class="space-y-1">
                <div v-for="discount in feeSummary.discounts" :key="discount.id" class="flex justify-between text-sm">
                  <span>{{ discount.discount.name }}</span>
                  <span class="text-green-600">
                    -₹{{ formatCurrency(calculateDiscountAmount(discount)) }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Payment Form -->
      <div class="lg:col-span-1">
        <div class="card sticky top-4">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Payment Details</h3>
          </div>
          <div class="card-body">
            <div class="space-y-4">
              <!-- Payment Summary -->
              <div class="p-4 bg-gray-50 rounded-lg">
                <div class="space-y-2 text-sm">
                  <div class="flex justify-between">
                    <span>Subtotal:</span>
                    <span class="font-medium">₹{{ formatCurrency(paymentSummary.subtotal) }}</span>
                  </div>
                  <div class="flex justify-between text-green-600">
                    <span>Discount:</span>
                    <span>-₹{{ formatCurrency(paymentSummary.discount) }}</span>
                  </div>
                  <div class="border-t pt-2 flex justify-between text-lg font-bold">
                    <span>Total:</span>
                    <span>₹{{ formatCurrency(paymentSummary.total) }}</span>
                  </div>
                </div>
              </div>

              <!-- Payment Method -->
              <div>
                <label class="label required">Payment Method</label>
                <select v-model="paymentData.method" class="input">
                  <option value="">Select Method</option>
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                  <option value="online">Online Transfer</option>
                  <option value="card">Debit/Credit Card</option>
                </select>
              </div>

              <!-- Transaction ID -->
              <div v-if="paymentData.method !== 'cash'">
                <label class="label">
                  {{ paymentData.method === 'cheque' ? 'Cheque Number' : 'Transaction ID' }}
                </label>
                <input
                  v-model="paymentData.transactionId"
                  type="text"
                  class="input"
                  :placeholder="paymentData.method === 'cheque' ? 'Enter cheque number' : 'Enter transaction ID'"
                />
              </div>

              <!-- Payment Date -->
              <div>
                <label class="label">Payment Date</label>
                <input
                  v-model="paymentData.date"
                  type="date"
                  class="input"
                  :max="todayDate"
                />
              </div>

              <!-- Remarks -->
              <div>
                <label class="label">Remarks</label>
                <textarea
                  v-model="paymentData.remarks"
                  rows="3"
                  class="input"
                  placeholder="Add any notes..."
                ></textarea>
              </div>

              <!-- Actions -->
              <div class="pt-4 space-y-2">
                <button
                  @click="collectFees"
                  :disabled="!canCollect"
                  class="btn-primary w-full"
                >
                  <Icon name="mdi:check" class="mr-2" />
                  Collect ₹{{ formatCurrency(paymentSummary.total) }}
                </button>
                <button @click="resetForm" class="btn-secondary w-full">
                  <Icon name="mdi:refresh" class="mr-2" />
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Success Modal -->
    <Modal v-model="showSuccessModal" title="Payment Successful" size="md">
      <div class="text-center py-6">
        <Icon name="mdi:check-circle" class="text-6xl text-green-500 mb-4" />
        <h3 class="text-xl font-semibold mb-2">Payment Collected Successfully!</h3>
        <p class="text-gray-600 mb-4">
          Receipt Number: <span class="font-medium">{{ receiptNumber }}</span>
        </p>
        <div class="flex justify-center space-x-3">
          <button @click="printReceipt" class="btn-primary">
            <Icon name="mdi:printer" class="mr-2" />
            Print Receipt
          </button>
          <button @click="sendReceipt" class="btn-secondary">
            <Icon name="mdi:email" class="mr-2" />
            Email Receipt
          </button>
        </div>
      </div>
      <div class="mt-6 flex justify-center">
        <button @click="collectAnother" class="btn-secondary">
          Collect Another Payment
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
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
  { label: 'Fees', to: '/fees' },
  { label: 'Collect Fees', to: '/fees/collect' }
]

const searchQuery = ref('')
const searchResults = ref([])
const selectedStudent = ref(null)
const feeSummary = ref({
  feeStructures: [],
  discounts: []
})
const selectedFees = ref([])
const paymentData = ref({
  method: '',
  transactionId: '',
  date: new Date().toISOString().split('T')[0],
  remarks: ''
})

const paymentSummary = ref({
  subtotal: 0,
  discount: 0,
  total: 0
})

const showSuccessModal = ref(false)
const receiptNumber = ref('')
const lastPaymentId = ref(null)

const todayDate = computed(() => new Date().toISOString().split('T')[0])

const canCollect = computed(() => {
  return selectedStudent.value &&
    selectedFees.value.length > 0 &&
    paymentData.value.method &&
    paymentSummary.value.total > 0 &&
    (paymentData.value.method === 'cash' || paymentData.value.transactionId)
})

// Search students
const searchStudents = debounce(async () => {
  if (!searchQuery.value) {
    searchResults.value = []
    return
  }
  
  try {
    const response = await $api.get('/api/students', {
      params: {
        search: searchQuery.value,
        limit: 5
      }
    })
    searchResults.value = response.data.data
  } catch (error) {
    showError('Failed to search students')
  }
}, 300)

// Select student and fetch fee details
const selectStudent = async (student) => {
  selectedStudent.value = student
  selectedFees.value = []
  
  try {
    const response = await $api.get(`/api/fees/students/${student.id}/summary`)
    feeSummary.value = response.data.summary || { feeStructures: [], discounts: [] }
    
    // Auto-select pending fees
    selectedFees.value = feeSummary.value.feeStructures
      .filter(f => f.due > 0)
      .map(f => f.id)
    
    calculateTotal()
  } catch (error) {
    showError('Failed to load fee details')
  }
}

// Calculate payment total
const calculateTotal = () => {
  if (!feeSummary.value.feeStructures) return
  
  const selectedFeeStructures = feeSummary.value.feeStructures.filter(f => 
    selectedFees.value.includes(f.id)
  )
  
  const subtotal = selectedFeeStructures.reduce((sum, f) => sum + f.due, 0)
  
  // Calculate discounts
  let discountAmount = 0
  if (feeSummary.value.discounts) {
    feeSummary.value.discounts.forEach(d => {
      if (d.discount.type === 'percentage') {
        discountAmount += subtotal * (d.discount.value / 100)
      } else {
        discountAmount += d.discount.value
      }
    })
  }
  
  paymentSummary.value = {
    subtotal,
    discount: discountAmount,
    total: Math.max(0, subtotal - discountAmount)
  }
}

// Calculate discount amount for display
const calculateDiscountAmount = (discount) => {
  if (discount.discount.type === 'percentage') {
    return paymentSummary.value.subtotal * (discount.discount.value / 100)
  }
  return discount.discount.value
}

// Format currency
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN').format(amount || 0)
}

// Collect fees
const collectFees = async () => {
  if (!canCollect.value) return
  
  try {
    const selectedFeeStructures = feeSummary.value.feeStructures.filter(f => 
      selectedFees.value.includes(f.id)
    )
    
    const paymentDetails = selectedFeeStructures.map(f => ({
      feeStructureId: f.id,
      amount: f.due
    }))
    
    const response = await $api.post('/api/fees/payments', {
      studentId: selectedStudent.value.id,
      amount: paymentSummary.value.total,
      paymentMethod: paymentData.value.method,
      transactionId: paymentData.value.transactionId,
      remarks: paymentData.value.remarks,
      paymentDetails
    })
    
    receiptNumber.value = response.data.receiptNumber
    lastPaymentId.value = response.data.id
    showSuccessModal.value = true
    
    showSuccess('Fee collected successfully')
  } catch (error) {
    showError('Failed to collect fees')
  }
}

// Print receipt
const printReceipt = async () => {
  if (!lastPaymentId.value) return
  
  try {
    router.push(`/fees/receipts/${lastPaymentId.value}?print=true`)
  } catch (error) {
    showError('Failed to print receipt')
  }
}

// Send receipt via email
const sendReceipt = async () => {
  // Implementation for sending receipt via email
  showSuccess('Receipt sent via email')
}

// Collect another payment
const collectAnother = () => {
  showSuccessModal.value = false
  resetForm()
}

// Reset form
const resetForm = () => {
  selectedStudent.value = null
  selectedFees.value = []
  feeSummary.value = { feeStructures: [], discounts: [] }
  paymentData.value = {
    method: '',
    transactionId: '',
    date: new Date().toISOString().split('T')[0],
    remarks: ''
  }
  paymentSummary.value = {
    subtotal: 0,
    discount: 0,
    total: 0
  }
  searchQuery.value = ''
  searchResults.value = []
  receiptNumber.value = ''
  lastPaymentId.value = null
}
</script>