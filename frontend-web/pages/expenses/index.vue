<template>
  <div class="container mx-auto px-4 py-8">
    <div class="bg-white rounded-lg shadow-lg p-6">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold text-gray-800">
          <Icon name="ic:baseline-receipt-long" class="mr-2 text-blue-600" />
          Expense Management
        </h1>
        <div class="flex space-x-2">
          <button
            @click="showStats = !showStats"
            class="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 flex items-center"
          >
            <Icon name="ic:baseline-bar-chart" class="mr-2" />
            Statistics
          </button>
          <NuxtLink
            to="/expenses/create"
            class="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 flex items-center"
          >
            <Icon name="ic:baseline-add" class="mr-2" />
            New Expense
          </NuxtLink>
        </div>
      </div>

      <!-- Statistics -->
      <div v-if="showStats" class="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="bg-blue-50 p-4 rounded-lg border">
          <h3 class="text-sm font-medium text-blue-800 mb-1">Total Expenses</h3>
          <p class="text-2xl font-bold text-blue-900">₹{{ stats.totalExpenses?.toLocaleString() || 0 }}</p>
        </div>
        <div class="bg-green-50 p-4 rounded-lg border">
          <h3 class="text-sm font-medium text-green-800 mb-1">Approved</h3>
          <p class="text-2xl font-bold text-green-900">₹{{ stats.approvedAmount?.toLocaleString() || 0 }}</p>
        </div>
        <div class="bg-yellow-50 p-4 rounded-lg border">
          <h3 class="text-sm font-medium text-yellow-800 mb-1">Pending</h3>
          <p class="text-2xl font-bold text-yellow-900">₹{{ stats.pendingAmount?.toLocaleString() || 0 }}</p>
        </div>
        <div class="bg-red-50 p-4 rounded-lg border">
          <h3 class="text-sm font-medium text-red-800 mb-1">Rejected</h3>
          <p class="text-2xl font-bold text-red-900">₹{{ stats.rejectedAmount?.toLocaleString() || 0 }}</p>
        </div>
      </div>

      <!-- Filters -->
      <div class="mb-6 grid grid-cols-1 md:grid-cols-5 gap-4">
        <select
          v-model="filters.status"
          @change="fetchExpenses"
          class="border border-gray-300 rounded-lg px-3 py-2"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        
        <select
          v-model="filters.categoryId"
          @change="fetchExpenses"
          class="border border-gray-300 rounded-lg px-3 py-2"
        >
          <option value="">All Categories</option>
          <option v-for="category in categories" :key="category.id" :value="category.id">
            {{ category.name }}
          </option>
        </select>

        <select
          v-model="filters.type"
          @change="fetchExpenses"
          class="border border-gray-300 rounded-lg px-3 py-2"
        >
          <option value="">All Types</option>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
        </select>

        <input
          type="month"
          v-model="filters.month"
          @change="fetchExpenses"
          class="border border-gray-300 rounded-lg px-3 py-2"
        />

        <input
          v-model="searchQuery"
          @input="debouncedSearch"
          placeholder="Search expenses..."
          class="border border-gray-300 rounded-lg px-3 py-2"
        />
      </div>

      <!-- Expenses List -->
      <div v-if="loading" class="flex justify-center py-8">
        <Icon name="eos-icons:loading" class="text-4xl text-blue-500" />
      </div>

      <div v-else-if="expenses.length === 0" class="text-center py-8 text-gray-500">
        <Icon name="ic:baseline-receipt-long" class="text-6xl mb-4" />
        <p>No expenses found</p>
        <NuxtLink
          to="/expenses/create"
          class="inline-block mt-4 bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
        >
          Create Your First Expense
        </NuxtLink>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="min-w-full table-auto">
          <thead>
            <tr class="bg-gray-50">
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Expense Details
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Category
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Amount
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody class="bg-white divide-y divide-gray-200">
            <tr
              v-for="expense in expenses"
              :key="expense.id"
              class="hover:bg-gray-50"
            >
              <td class="px-6 py-4">
                <div>
                  <p class="font-medium text-gray-900">{{ expense.title }}</p>
                  <p class="text-sm text-gray-500" v-if="expense.description">
                    {{ expense.description }}
                  </p>
                  <p class="text-sm text-gray-500" v-if="expense.vendor">
                    Vendor: {{ expense.vendor }}
                  </p>
                </div>
              </td>
              <td class="px-6 py-4">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {{ expense.category.name }}
                </span>
                <div v-if="expense.type === 'income'" class="mt-1">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Income
                  </span>
                </div>
              </td>
              <td class="px-6 py-4">
                <span :class="expense.type === 'income' ? 'text-green-600' : 'text-gray-900'" class="font-semibold">
                  {{ expense.type === 'income' ? '+' : '-' }}₹{{ expense.amount.toLocaleString() }}
                </span>
                <div v-if="expense.paymentMethod" class="text-sm text-gray-500">
                  {{ expense.paymentMethod }}
                </div>
              </td>
              <td class="px-6 py-4 text-sm text-gray-500">
                {{ formatDate(expense.date) }}
              </td>
              <td class="px-6 py-4">
                <span
                  :class="{
                    'bg-yellow-100 text-yellow-800': expense.status === 'pending',
                    'bg-green-100 text-green-800': expense.status === 'approved',
                    'bg-red-100 text-red-800': expense.status === 'rejected'
                  }"
                  class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                >
                  {{ expense.status.charAt(0).toUpperCase() + expense.status.slice(1) }}
                </span>
                <div v-if="expense.approvedBy && expense.status === 'approved'" class="text-xs text-gray-500 mt-1">
                  by {{ expense.approvedBy.name }}
                </div>
                <div v-if="expense.rejectedReason && expense.status === 'rejected'" class="text-xs text-red-600 mt-1">
                  {{ expense.rejectedReason }}
                </div>
              </td>
              <td class="px-6 py-4 text-sm font-medium">
                <div class="flex space-x-2">
                  <NuxtLink
                    :to="`/expenses/${expense.id}`"
                    class="text-indigo-600 hover:text-indigo-900"
                  >
                    View
                  </NuxtLink>
                  <NuxtLink
                    v-if="canEdit(expense)"
                    :to="`/expenses/${expense.id}/edit`"
                    class="text-blue-600 hover:text-blue-900"
                  >
                    Edit
                  </NuxtLink>
                  <button
                    v-if="canApprove(expense)"
                    @click="approveExpense(expense.id)"
                    class="text-green-600 hover:text-green-900"
                  >
                    Approve
                  </button>
                  <button
                    v-if="canReject(expense)"
                    @click="showRejectModal(expense)"
                    class="text-red-600 hover:text-red-900"
                  >
                    Reject
                  </button>
                  <button
                    v-if="canDelete(expense)"
                    @click="deleteExpense(expense.id)"
                    class="text-red-600 hover:text-red-900"
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="totalPages > 1" class="mt-6 flex justify-center space-x-2">
        <button
          @click="changePage(currentPage - 1)"
          :disabled="currentPage === 1"
          class="bg-gray-200 text-gray-600 px-3 py-1 rounded disabled:opacity-50"
        >
          Previous
        </button>
        <span class="px-3 py-1">{{ currentPage }} / {{ totalPages }}</span>
        <button
          @click="changePage(currentPage + 1)"
          :disabled="currentPage === totalPages"
          class="bg-gray-200 text-gray-600 px-3 py-1 rounded disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>

    <!-- Rejection Modal -->
    <div v-if="showRejectExpenseModal" class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h3 class="text-lg font-semibold mb-4">Reject Expense</h3>
        <p class="text-gray-600 mb-4">
          Please provide a reason for rejecting this expense:
        </p>
        <textarea
          v-model="rejectReason"
          rows="3"
          class="w-full border border-gray-300 rounded-lg px-3 py-2"
          placeholder="Reason for rejection..."
          required
        ></textarea>
        <div class="flex justify-end space-x-2 mt-4">
          <button
            @click="showRejectExpenseModal = false"
            class="bg-gray-300 text-gray-700 px-4 py-2 rounded"
          >
            Cancel
          </button>
          <button
            @click="rejectExpense"
            :disabled="!rejectReason.trim()"
            class="bg-red-500 text-white px-4 py-2 rounded disabled:opacity-50"
          >
            Reject
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'
import { debounce } from 'lodash'

definePageMeta({
  middleware: 'auth'
})

const authStore = useAuthStore()

const loading = ref(false)
const expenses = ref([])
const categories = ref([])
const stats = ref({})
const currentPage = ref(1)
const totalPages = ref(1)
const searchQuery = ref('')
const showStats = ref(true)

const showRejectExpenseModal = ref(false)
const selectedExpenseForReject = ref(null)
const rejectReason = ref('')

const filters = reactive({
  status: '',
  categoryId: '',
  type: '',
  month: new Date().toISOString().slice(0, 7) // Current month
})

const fetchExpenses = async () => {
  try {
    loading.value = true
    const params = new URLSearchParams({
      page: currentPage.value.toString(),
      limit: '20'
    })

    if (filters.status) params.append('status', filters.status)
    if (filters.categoryId) params.append('categoryId', filters.categoryId)
    if (filters.type) params.append('type', filters.type)
    if (filters.month) params.append('month', filters.month)
    if (searchQuery.value) params.append('search', searchQuery.value)

    const { data } = await $fetch(`/api/expenses?${params}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })

    expenses.value = data.expenses
    totalPages.value = data.pagination?.totalPages || 1
  } catch (error) {
    console.error('Failed to fetch expenses:', error)
    useNuxtApp().$toast.error('Failed to load expenses')
  } finally {
    loading.value = false
  }
}

const fetchStats = async () => {
  try {
    const params = new URLSearchParams()
    if (filters.month) params.append('month', filters.month)

    const { data } = await $fetch(`/api/expenses/stats?${params}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })

    stats.value = data
  } catch (error) {
    console.error('Failed to fetch expense stats:', error)
  }
}

const fetchCategories = async () => {
  try {
    const { data } = await $fetch('/api/expenses/categories', {
      method: 'GET',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })

    categories.value = data
  } catch (error) {
    console.error('Failed to fetch categories:', error)
  }
}

const approveExpense = async (expenseId) => {
  if (!confirm('Are you sure you want to approve this expense?')) return

  try {
    await $fetch(`/api/expenses/${expenseId}/approve`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })

    useNuxtApp().$toast.success('Expense approved successfully')
    fetchExpenses()
    fetchStats()
  } catch (error) {
    console.error('Failed to approve expense:', error)
    useNuxtApp().$toast.error('Failed to approve expense')
  }
}

const showRejectModal = (expense) => {
  selectedExpenseForReject.value = expense
  rejectReason.value = ''
  showRejectExpenseModal.value = true
}

const rejectExpense = async () => {
  if (!selectedExpenseForReject.value || !rejectReason.value.trim()) return

  try {
    await $fetch(`/api/expenses/${selectedExpenseForReject.value.id}/reject`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${authStore.token}` },
      body: { reason: rejectReason.value.trim() }
    })

    useNuxtApp().$toast.success('Expense rejected successfully')
    showRejectExpenseModal.value = false
    fetchExpenses()
    fetchStats()
  } catch (error) {
    console.error('Failed to reject expense:', error)
    useNuxtApp().$toast.error('Failed to reject expense')
  }
}

const deleteExpense = async (expenseId) => {
  if (!confirm('Are you sure you want to delete this expense? This action cannot be undone.')) return

  try {
    await $fetch(`/api/expenses/${expenseId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })

    useNuxtApp().$toast.success('Expense deleted successfully')
    fetchExpenses()
    fetchStats()
  } catch (error) {
    console.error('Failed to delete expense:', error)
    useNuxtApp().$toast.error('Failed to delete expense')
  }
}

const changePage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    fetchExpenses()
  }
}

const debouncedSearch = debounce(() => {
  currentPage.value = 1
  fetchExpenses()
}, 300)

const canEdit = (expense) => {
  // Users can edit their own pending expenses
  return expense.status === 'pending' && expense.submittedBy?.id === authStore.user?.id
}

const canApprove = (expense) => {
  // Only approvers can approve pending expenses
  return expense.status === 'pending' && authStore.hasPermission('expense.approve')
}

const canReject = (expense) => {
  // Only approvers can reject pending expenses
  return expense.status === 'pending' && authStore.hasPermission('expense.approve')
}

const canDelete = (expense) => {
  // Users can delete their own pending expenses, admins can delete any
  return (expense.status === 'pending' && expense.submittedBy?.id === authStore.user?.id) || 
         authStore.hasPermission('expense.delete')
}

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-IN')
}

onMounted(() => {
  fetchExpenses()
  fetchStats()
  fetchCategories()
})
</script>