<template>
  <div>
    <PageHeader title="Fee Status" :breadcrumbs="breadcrumbs">
      <template #actions>
        <select v-model="selectedChildId" class="input" @change="fetchFeeDetails">
          <option value="">All Children</option>
          <option v-for="child in children" :key="child.studentId" :value="child.studentId">
            {{ child.student.user.name }}
          </option>
        </select>
      </template>
    </PageHeader>

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Total Fees</p>
              <p class="text-2xl font-bold">₹{{ formatCurrency(feeSummary.totalFees) }}</p>
            </div>
            <Icon name="mdi:currency-inr" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Paid Amount</p>
              <p class="text-2xl font-bold text-green-600">₹{{ formatCurrency(feeSummary.paidAmount) }}</p>
            </div>
            <Icon name="mdi:check-circle" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Due Amount</p>
              <p class="text-2xl font-bold text-red-600">₹{{ formatCurrency(feeSummary.dueAmount) }}</p>
            </div>
            <Icon name="mdi:alert-circle" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Next Due Date</p>
              <p class="text-lg font-bold">{{ formatDate(feeSummary.nextDueDate) }}</p>
            </div>
            <Icon name="mdi:calendar-alert" class="text-3xl text-orange-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Fee Structure -->
      <div class="lg:col-span-2">
        <div class="card">
          <div class="card-header flex justify-between items-center">
            <h3 class="text-lg font-semibold">Fee Structure</h3>
            <select v-model="selectedAcademicYear" class="input input-sm">
              <option value="2024-2025">2024-2025</option>
              <option value="2023-2024">2023-2024</option>
            </select>
          </div>
          <div class="card-body">
            <div class="overflow-x-auto">
              <table class="table">
                <thead>
                  <tr>
                    <th>Fee Category</th>
                    <th>Frequency</th>
                    <th>Amount</th>
                    <th>Due Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="fee in feeStructure" :key="fee.id">
                    <td>
                      <div>
                        <p class="font-medium">{{ fee.categoryName }}</p>
                        <p class="text-xs text-gray-600">{{ fee.description }}</p>
                      </div>
                    </td>
                    <td>{{ fee.frequency }}</td>
                    <td class="font-medium">₹{{ formatCurrency(fee.amount) }}</td>
                    <td>{{ formatDate(fee.dueDate) }}</td>
                    <td>
                      <span :class="getFeeStatusClass(fee.status)">
                        {{ fee.status }}
                      </span>
                    </td>
                    <td>
                      <button 
                        v-if="fee.status === 'pending' || fee.status === 'overdue'"
                        @click="payFee(fee)"
                        class="btn-primary btn-sm"
                      >
                        Pay Now
                      </button>
                      <button 
                        v-else
                        @click="viewReceipt(fee)"
                        class="btn-secondary btn-sm"
                      >
                        View Receipt
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Installment Options -->
            <div v-if="installmentOptions.length > 0" class="mt-6 p-4 bg-blue-50 rounded-lg">
              <h4 class="font-medium text-blue-900 mb-2">Installment Options Available</h4>
              <p class="text-sm text-blue-800 mb-3">You can pay fees in installments for the following categories:</p>
              <div class="space-y-2">
                <div v-for="option in installmentOptions" :key="option.id" class="flex items-center justify-between">
                  <span class="text-sm">{{ option.category }}</span>
                  <button @click="viewInstallmentPlan(option)" class="text-blue-600 hover:text-blue-800 text-sm">
                    View Plan →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Pending Fees by Child -->
        <div class="card mt-6">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Pending Fees by Child</h3>
          </div>
          <div class="card-body">
            <div class="space-y-4">
              <div 
                v-for="child in childrenWithFees" 
                :key="child.studentId"
                class="border rounded-lg p-4"
              >
                <div class="flex justify-between items-start mb-3">
                  <div>
                    <h4 class="font-medium">{{ child.name }}</h4>
                    <p class="text-sm text-gray-600">{{ child.class }} - Roll No: {{ child.rollNumber }}</p>
                  </div>
                  <div class="text-right">
                    <p class="text-sm text-gray-600">Total Due</p>
                    <p class="text-xl font-bold text-red-600">₹{{ formatCurrency(child.totalDue) }}</p>
                  </div>
                </div>

                <div class="space-y-2">
                  <div 
                    v-for="fee in child.pendingFees" 
                    :key="fee.id"
                    class="flex justify-between items-center text-sm"
                  >
                    <span>{{ fee.category }}</span>
                    <span class="text-red-600">₹{{ formatCurrency(fee.amount) }}</span>
                  </div>
                </div>

                <div class="mt-3 flex justify-end">
                  <button @click="payAllFees(child)" class="btn-primary btn-sm">
                    Pay All (₹{{ formatCurrency(child.totalDue) }})
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Quick Actions -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Quick Actions</h3>
          </div>
          <div class="card-body space-y-3">
            <button @click="payAllPendingFees" class="btn-primary w-full">
              <Icon name="mdi:currency-inr" class="mr-2" />
              Pay All Pending Fees
            </button>
            <button @click="downloadFeeStatement" class="btn-secondary w-full">
              <Icon name="mdi:download" class="mr-2" />
              Download Fee Statement
            </button>
            <button @click="requestFeeCertificate" class="btn-secondary w-full">
              <Icon name="mdi:certificate" class="mr-2" />
              Request Fee Certificate
            </button>
          </div>
        </div>

        <!-- Payment Methods -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Payment Methods</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div class="flex items-center space-x-3">
                <Icon name="mdi:credit-card" class="text-2xl text-blue-500" />
                <div>
                  <p class="font-medium text-sm">Credit/Debit Card</p>
                  <p class="text-xs text-gray-600">Instant payment</p>
                </div>
              </div>
              <div class="flex items-center space-x-3">
                <Icon name="mdi:bank" class="text-2xl text-green-500" />
                <div>
                  <p class="font-medium text-sm">Net Banking</p>
                  <p class="text-xs text-gray-600">All major banks</p>
                </div>
              </div>
              <div class="flex items-center space-x-3">
                <Icon name="mdi:cellphone" class="text-2xl text-purple-500" />
                <div>
                  <p class="font-medium text-sm">UPI</p>
                  <p class="text-xs text-gray-600">Google Pay, PhonePe, Paytm</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Fee Reminders -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Upcoming Due Dates</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div 
                v-for="reminder in upcomingDueDates" 
                :key="reminder.id"
                class="p-3 rounded-lg"
                :class="reminder.daysUntilDue <= 7 ? 'bg-red-50' : 'bg-yellow-50'"
              >
                <div class="flex justify-between items-start">
                  <div>
                    <p class="font-medium text-sm">{{ reminder.category }}</p>
                    <p class="text-xs text-gray-600">{{ reminder.childName }}</p>
                  </div>
                  <p class="font-medium text-sm">₹{{ formatCurrency(reminder.amount) }}</p>
                </div>
                <p class="text-xs mt-1" :class="reminder.daysUntilDue <= 7 ? 'text-red-600' : 'text-yellow-600'">
                  Due in {{ reminder.daysUntilDue }} days
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Discounts & Scholarships -->
        <div v-if="discounts.length > 0" class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Discounts & Scholarships</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="discount in discounts" :key="discount.id" class="flex justify-between items-center">
                <div>
                  <p class="font-medium text-sm">{{ discount.name }}</p>
                  <p class="text-xs text-gray-600">{{ discount.childName }}</p>
                </div>
                <p class="font-medium text-green-600">{{ discount.percentage }}%</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Payment Modal -->
    <Modal v-model="showPaymentModal" title="Make Payment" size="lg">
      <div v-if="selectedFee" class="space-y-4">
        <div class="bg-gray-50 rounded-lg p-4">
          <h4 class="font-medium">Payment Summary</h4>
          <div class="mt-3 space-y-2">
            <div class="flex justify-between text-sm">
              <span>Fee Category:</span>
              <span>{{ selectedFee.categoryName }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span>Student:</span>
              <span>{{ selectedFee.studentName }}</span>
            </div>
            <div class="flex justify-between text-sm">
              <span>Amount:</span>
              <span class="font-medium">₹{{ formatCurrency(selectedFee.amount) }}</span>
            </div>
          </div>
        </div>

        <div>
          <label class="label required">Payment Method</label>
          <select v-model="paymentForm.method" class="input" required>
            <option value="">Select Payment Method</option>
            <option value="card">Credit/Debit Card</option>
            <option value="netbanking">Net Banking</option>
            <option value="upi">UPI</option>
          </select>
        </div>

        <!-- Card Details (if card selected) -->
        <div v-if="paymentForm.method === 'card'" class="space-y-3">
          <div>
            <label class="label required">Card Number</label>
            <input 
              v-model="paymentForm.cardNumber" 
              type="text" 
              class="input"
              placeholder="1234 5678 9012 3456"
              maxlength="19"
              required
            />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="label required">Expiry Date</label>
              <input 
                v-model="paymentForm.expiryDate" 
                type="text" 
                class="input"
                placeholder="MM/YY"
                maxlength="5"
                required
              />
            </div>
            <div>
              <label class="label required">CVV</label>
              <input 
                v-model="paymentForm.cvv" 
                type="text" 
                class="input"
                placeholder="123"
                maxlength="3"
                required
              />
            </div>
          </div>
        </div>

        <!-- UPI Details (if UPI selected) -->
        <div v-if="paymentForm.method === 'upi'">
          <label class="label required">UPI ID</label>
          <input 
            v-model="paymentForm.upiId" 
            type="text" 
            class="input"
            placeholder="yourname@upi"
            required
          />
        </div>
      </div>

      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showPaymentModal = false" class="btn-secondary">
          Cancel
        </button>
        <button @click="processPayment" class="btn-primary">
          Pay ₹{{ formatCurrency(selectedFee?.amount || 0) }}
        </button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const router = useRouter()
const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Parent Portal', to: '/parent/dashboard' },
  { label: 'Fee Status', to: '/parent/fees' }
]

const loading = ref(false)
const children = ref([])
const selectedChildId = ref('')
const selectedAcademicYear = ref('2024-2025')
const feeStructure = ref([])
const childrenWithFees = ref([])
const upcomingDueDates = ref([])
const installmentOptions = ref([])
const discounts = ref([])

const showPaymentModal = ref(false)
const selectedFee = ref(null)
const paymentForm = ref({
  method: '',
  cardNumber: '',
  expiryDate: '',
  cvv: '',
  upiId: ''
})

const feeSummary = ref({
  totalFees: 0,
  paidAmount: 0,
  dueAmount: 0,
  nextDueDate: null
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

// Fetch fee details
const fetchFeeDetails = async () => {
  loading.value = true
  try {
    const params = { academicYear: selectedAcademicYear.value }
    if (selectedChildId.value) {
      params.studentId = selectedChildId.value
    }
    
    const response = await $api.get('/api/parent/fees', { params })
    feeStructure.value = response.data.feeStructure
    feeSummary.value = response.data.summary
    childrenWithFees.value = response.data.childrenWithFees
    upcomingDueDates.value = response.data.upcomingDueDates
    installmentOptions.value = response.data.installmentOptions
    discounts.value = response.data.discounts
  } catch (error) {
    showError('Failed to load fee details')
  } finally {
    loading.value = false
  }
}

// Get fee status class
const getFeeStatusClass = (status) => {
  const classes = {
    paid: 'badge badge-green',
    pending: 'badge badge-yellow',
    overdue: 'badge badge-red',
    partial: 'badge badge-blue'
  }
  return classes[status] || 'badge badge-gray'
}

// Pay fee
const payFee = (fee) => {
  selectedFee.value = fee
  paymentForm.value = {
    method: '',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    upiId: ''
  }
  showPaymentModal.value = true
}

// Process payment
const processPayment = async () => {
  if (!paymentForm.value.method) {
    showError('Please select a payment method')
    return
  }
  
  try {
    await $api.post('/api/parent/fees/pay', {
      feeId: selectedFee.value.id,
      amount: selectedFee.value.amount,
      paymentMethod: paymentForm.value.method,
      paymentDetails: paymentForm.value
    })
    
    showSuccess('Payment successful! Receipt has been sent to your email.')
    showPaymentModal.value = false
    fetchFeeDetails()
  } catch (error) {
    showError('Payment failed. Please try again.')
  }
}

// View receipt
const viewReceipt = (fee) => {
  router.push(`/parent/payments?receiptId=${fee.paymentId}`)
}

// Pay all fees for a child
const payAllFees = (child) => {
  // Implement bulk payment
  showSuccess('Redirecting to payment gateway...')
}

// Pay all pending fees
const payAllPendingFees = () => {
  if (feeSummary.value.dueAmount === 0) {
    showError('No pending fees to pay')
    return
  }
  
  // Implement bulk payment for all children
  showSuccess('Preparing bulk payment...')
}

// Download fee statement
const downloadFeeStatement = () => {
  // Implement download functionality
  showSuccess('Downloading fee statement...')
}

// Request fee certificate
const requestFeeCertificate = async () => {
  try {
    await $api.post('/api/parent/fees/certificate/request')
    showSuccess('Fee certificate request submitted successfully')
  } catch (error) {
    showError('Failed to request fee certificate')
  }
}

// View installment plan
const viewInstallmentPlan = (option) => {
  // Show installment plan details
  console.log('View installment plan:', option)
}

onMounted(() => {
  fetchChildren()
  fetchFeeDetails()
})
</script>