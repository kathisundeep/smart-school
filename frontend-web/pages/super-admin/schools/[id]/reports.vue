<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
    <!-- Header -->
    <div class="mb-8">
      <div class="flex items-center justify-between">
        <div>
          <div class="flex items-center space-x-4 mb-2">
            <Button variant="ghost" @click="router.back()">
              <Icon name="heroicons:arrow-left" class="h-4 w-4" />
            </Button>
            <h1 class="text-2xl font-bold text-gray-900 dark:text-white">School Reports</h1>
          </div>
          <p class="text-gray-600 dark:text-gray-400 ml-10">
            Analytics and reports for {{ school?.name }}
          </p>
        </div>
        <div class="flex items-center space-x-3">
          <Select
            v-model="dateRange"
            :options="dateRangeOptions"
            class="w-48"
          />
          <Button variant="secondary">
            <Icon name="heroicons:arrow-down-tray" class="h-4 w-4 mr-2" />
            Export All
          </Button>
        </div>
      </div>
    </div>

    <!-- Key Metrics -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      <Card v-for="metric in keyMetrics" :key="metric.label">
        <div>
          <p class="text-sm text-gray-600 dark:text-gray-400">{{ metric.label }}</p>
          <p class="text-2xl font-bold text-gray-900 dark:text-white mt-1">{{ metric.value }}</p>
          <div class="flex items-center mt-2">
            <Icon
              :name="metric.trend > 0 ? 'heroicons:arrow-up' : 'heroicons:arrow-down'"
              :class="[
                'h-4 w-4 mr-1',
                metric.trend > 0 ? 'text-green-600' : 'text-red-600'
              ]"
            />
            <span :class="[
              'text-sm',
              metric.trend > 0 ? 'text-green-600' : 'text-red-600'
            ]">
              {{ Math.abs(metric.trend) }}%
            </span>
            <span class="text-sm text-gray-500 ml-1">vs last month</span>
          </div>
        </div>
      </Card>
    </div>

    <!-- Charts Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      <!-- User Growth Chart -->
      <Card>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">User Growth</h3>
            <Button variant="ghost" size="sm">
              <Icon name="heroicons:arrow-down-tray" class="h-4 w-4" />
            </Button>
          </div>
        </template>
        <div class="h-64 flex items-center justify-center text-gray-500">
          <!-- Chart would go here -->
          <div class="text-center">
            <Icon name="heroicons:chart-bar" class="h-12 w-12 mx-auto mb-2" />
            <p>User growth chart</p>
          </div>
        </div>
      </Card>

      <!-- Revenue Chart -->
      <Card>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Revenue Trend</h3>
            <Button variant="ghost" size="sm">
              <Icon name="heroicons:arrow-down-tray" class="h-4 w-4" />
            </Button>
          </div>
        </template>
        <div class="h-64 flex items-center justify-center text-gray-500">
          <!-- Chart would go here -->
          <div class="text-center">
            <Icon name="heroicons:currency-dollar" class="h-12 w-12 mx-auto mb-2" />
            <p>Revenue trend chart</p>
          </div>
        </div>
      </Card>

      <!-- Activity Heatmap -->
      <Card>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Activity Heatmap</h3>
            <Button variant="ghost" size="sm">
              <Icon name="heroicons:arrow-down-tray" class="h-4 w-4" />
            </Button>
          </div>
        </template>
        <div class="h-64 flex items-center justify-center text-gray-500">
          <!-- Heatmap would go here -->
          <div class="text-center">
            <Icon name="heroicons:calendar-days" class="h-12 w-12 mx-auto mb-2" />
            <p>Activity heatmap</p>
          </div>
        </div>
      </Card>

      <!-- Module Usage -->
      <Card>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Module Usage</h3>
            <Button variant="ghost" size="sm">
              <Icon name="heroicons:arrow-down-tray" class="h-4 w-4" />
            </Button>
          </div>
        </template>
        <div class="space-y-4">
          <div v-for="module in moduleUsage" :key="module.name" class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-sm font-medium text-gray-700 dark:text-gray-300">{{ module.name }}</span>
              <span class="text-sm text-gray-500">{{ module.usage }}%</span>
            </div>
            <div class="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                :class="['h-2 rounded-full', module.color]"
                :style="{ width: `${module.usage}%` }"
              ></div>
            </div>
          </div>
        </div>
      </Card>
    </div>

    <!-- Detailed Reports -->
    <div class="space-y-6">
      <!-- User Report -->
      <Card>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">User Report</h3>
            <div class="flex items-center space-x-3">
              <Select
                v-model="userReportType"
                :options="[
                  { value: 'all', label: 'All Users' },
                  { value: 'students', label: 'Students' },
                  { value: 'teachers', label: 'Teachers' },
                  { value: 'parents', label: 'Parents' }
                ]"
                class="w-32"
              />
              <Button variant="ghost" size="sm">
                <Icon name="heroicons:arrow-down-tray" class="h-4 w-4" />
                Export
              </Button>
            </div>
          </div>
        </template>
        
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead>
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Role
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Total
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Active
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Inactive
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  New This Month
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Avg. Login/Week
                </th>
              </tr>
            </thead>
            <tbody class="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              <tr v-for="report in userReports" :key="report.role">
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                  {{ report.role }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {{ report.total }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {{ report.active }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {{ report.inactive }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  +{{ report.newThisMonth }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                  {{ report.avgLogin }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <!-- Financial Report -->
      <Card>
        <template #header>
          <div class="flex items-center justify-between">
            <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Financial Summary</h3>
            <Button variant="ghost" size="sm">
              <Icon name="heroicons:arrow-down-tray" class="h-4 w-4" />
              Export
            </Button>
          </div>
        </template>
        
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div class="text-center">
            <p class="text-sm text-gray-600 dark:text-gray-400">Monthly Subscription</p>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">${{ monthlyRevenue }}</p>
          </div>
          <div class="text-center">
            <p class="text-sm text-gray-600 dark:text-gray-400">Additional Fees</p>
            <p class="text-2xl font-bold text-gray-900 dark:text-white">$0</p>
          </div>
          <div class="text-center">
            <p class="text-sm text-gray-600 dark:text-gray-400">Total Revenue</p>
            <p class="text-2xl font-bold text-green-600">${{ monthlyRevenue }}</p>
          </div>
        </div>

        <div class="border-t pt-4">
          <h4 class="font-medium text-gray-900 dark:text-white mb-3">Payment History</h4>
          <div class="space-y-2">
            <div v-for="payment in paymentHistory" :key="payment.id" class="flex items-center justify-between py-2">
              <div>
                <p class="text-sm font-medium text-gray-900 dark:text-white">{{ payment.description }}</p>
                <p class="text-xs text-gray-500">{{ payment.date }}</p>
              </div>
              <div class="text-right">
                <p class="text-sm font-medium text-gray-900 dark:text-white">${{ payment.amount }}</p>
                <Badge :variant="payment.status === 'paid' ? 'success' : 'warning'" size="xs">
                  {{ payment.status }}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import axios from 'axios'

// Use super-admin-dashboard layout
definePageMeta({
  layout: 'super-admin-dashboard',
  middleware: 'auth'
})

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()

// State
const school = ref<any>(null)
const dateRange = ref('30days')
const userReportType = ref('all')

// Options
const dateRangeOptions = [
  { value: '7days', label: 'Last 7 days' },
  { value: '30days', label: 'Last 30 days' },
  { value: '90days', label: 'Last 90 days' },
  { value: '1year', label: 'Last year' }
]

// Mock data
const keyMetrics = ref([
  { label: 'Active Users', value: '1,234', trend: 12 },
  { label: 'Student Attendance', value: '94.5%', trend: 2 },
  { label: 'Monthly Revenue', value: '$299', trend: 0 },
  { label: 'Support Tickets', value: '3', trend: -25 }
])

const moduleUsage = ref([
  { name: 'Attendance', usage: 95, color: 'bg-green-500' },
  { name: 'Homework', usage: 78, color: 'bg-blue-500' },
  { name: 'Exams', usage: 65, color: 'bg-purple-500' },
  { name: 'Fee Management', usage: 82, color: 'bg-orange-500' },
  { name: 'Transport', usage: 45, color: 'bg-pink-500' }
])

const userReports = ref([
  { role: 'Students', total: 850, active: 820, inactive: 30, newThisMonth: 45, avgLogin: 4.2 },
  { role: 'Teachers', total: 65, active: 63, inactive: 2, newThisMonth: 3, avgLogin: 5.8 },
  { role: 'Parents', total: 1200, active: 980, inactive: 220, newThisMonth: 72, avgLogin: 2.1 },
  { role: 'Admin/Staff', total: 12, active: 12, inactive: 0, newThisMonth: 0, avgLogin: 6.5 }
])

const paymentHistory = ref([
  { id: 1, description: 'Premium Plan - December 2023', date: 'Dec 1, 2023', amount: 299, status: 'paid' },
  { id: 2, description: 'Premium Plan - November 2023', date: 'Nov 1, 2023', amount: 299, status: 'paid' },
  { id: 3, description: 'Premium Plan - October 2023', date: 'Oct 1, 2023', amount: 299, status: 'paid' }
])

// Computed
const monthlyRevenue = computed(() => {
  const planPrices: Record<string, number> = {
    basic: 99,
    premium: 299,
    enterprise: 999
  }
  return planPrices[school.value?.subscriptionPlan || 'basic'] || 0
})

// Methods
const getAuthHeader = () => {
  const token = localStorage.getItem('auth-token')
  return { Authorization: `Bearer ${token}` }
}

const fetchSchool = async () => {
  try {
    const response = await axios.get(
      `${config.public.apiBase}/super-admin/tenants/${route.params.id}`,
      { headers: getAuthHeader() }
    )
    school.value = response.data
  } catch (error) {
    console.error('Failed to fetch school:', error)
  }
}

onMounted(() => {
  fetchSchool()
})
</script>