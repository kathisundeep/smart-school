<template>
  <div>
    <PageHeader title="Financial Reports" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="outline" @click="printReport">
          <Icon name="mdi:printer" class="mr-2" />
          Print
        </Button>
        <Button variant="primary" @click="exportReport">
          <Icon name="mdi:download" class="mr-2" />
          Export
        </Button>
      </template>
    </PageHeader>

    <!-- Report Filters -->
    <Card class="mb-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Select
          v-model="filters.reportType"
          label="Report Type"
          :options="reportTypes"
          @change="generateReport"
        />
        <Input
          v-model="filters.startDate"
          type="date"
          label="Start Date"
          @change="generateReport"
        />
        <Input
          v-model="filters.endDate"
          type="date"
          label="End Date"
          @change="generateReport"
        />
        <Select
          v-model="filters.groupBy"
          label="Group By"
          :options="[
            { value: 'daily', label: 'Daily' },
            { value: 'weekly', label: 'Weekly' },
            { value: 'monthly', label: 'Monthly' },
            { value: 'yearly', label: 'Yearly' }
          ]"
          @change="generateReport"
        />
      </div>
    </Card>

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <Card v-for="summary in summaryCards" :key="summary.label">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm text-gray-600">{{ summary.label }}</p>
            <p class="text-2xl font-bold">{{ formatCurrency(summary.value) }}</p>
            <p v-if="summary.change" :class="[
              'text-xs mt-1',
              summary.changeType === 'increase' ? 'text-green-600' : 'text-red-600'
            ]">
              <Icon :name="summary.changeType === 'increase' ? 'mdi:trending-up' : 'mdi:trending-down'" class="inline" />
              {{ summary.change }} from last period
            </p>
          </div>
          <div :class="['p-3 rounded-full', summary.bgClass]">
            <Icon :name="summary.icon" :class="['h-6 w-6', summary.iconClass]" />
          </div>
        </div>
      </Card>
    </div>

    <!-- Report Content -->
    <div v-if="filters.reportType">
      <!-- Income Statement -->
      <Card v-if="filters.reportType === 'income'" class="mb-6">
        <template #header>
          <h3 class="text-lg font-semibold">Income Statement</h3>
        </template>
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">% of Total</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr v-for="item in incomeData" :key="item.category" class="hover:bg-gray-50">
                <td class="px-4 py-3 font-medium">{{ item.category }}</td>
                <td class="px-4 py-3 text-right">{{ formatCurrency(item.amount) }}</td>
                <td class="px-4 py-3 text-right">{{ item.percentage }}%</td>
              </tr>
              <tr class="bg-gray-50 font-bold">
                <td class="px-4 py-3">Total Income</td>
                <td class="px-4 py-3 text-right">{{ formatCurrency(totalIncome) }}</td>
                <td class="px-4 py-3 text-right">100%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <!-- Expense Report -->
      <Card v-if="filters.reportType === 'expense'" class="mb-6">
        <template #header>
          <h3 class="text-lg font-semibold">Expense Report</h3>
        </template>
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Budget</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actual</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Variance</th>
                <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">% Used</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr v-for="expense in expenseData" :key="expense.category" class="hover:bg-gray-50">
                <td class="px-4 py-3 font-medium">{{ expense.category }}</td>
                <td class="px-4 py-3 text-right">{{ formatCurrency(expense.budget) }}</td>
                <td class="px-4 py-3 text-right">{{ formatCurrency(expense.actual) }}</td>
                <td class="px-4 py-3 text-right" :class="expense.variance > 0 ? 'text-green-600' : 'text-red-600'">
                  {{ formatCurrency(Math.abs(expense.variance)) }}
                </td>
                <td class="px-4 py-3 text-right">
                  <div class="flex items-center justify-end">
                    <span class="mr-2">{{ expense.percentUsed }}%</span>
                    <div class="w-20 bg-gray-200 rounded-full h-2">
                      <div 
                        class="h-2 rounded-full"
                        :class="expense.percentUsed > 100 ? 'bg-red-500' : expense.percentUsed > 80 ? 'bg-yellow-500' : 'bg-green-500'"
                        :style="{ width: `${Math.min(expense.percentUsed, 100)}%` }"
                      ></div>
                    </div>
                  </div>
                </td>
              </tr>
              <tr class="bg-gray-50 font-bold">
                <td class="px-4 py-3">Total Expenses</td>
                <td class="px-4 py-3 text-right">{{ formatCurrency(totalBudget) }}</td>
                <td class="px-4 py-3 text-right">{{ formatCurrency(totalActual) }}</td>
                <td class="px-4 py-3 text-right" :class="totalVariance > 0 ? 'text-green-600' : 'text-red-600'">
                  {{ formatCurrency(Math.abs(totalVariance)) }}
                </td>
                <td class="px-4 py-3 text-right">{{ totalPercentUsed }}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <!-- Fee Collection Report -->
      <Card v-if="filters.reportType === 'fee_collection'" class="mb-6">
        <template #header>
          <h3 class="text-lg font-semibold">Fee Collection Report</h3>
        </template>
        <Tabs v-model="feeReportTab">
          <TabsItem value="by_class" label="By Class">
            <div class="overflow-x-auto">
              <table class="w-full">
                <thead class="bg-gray-50">
                  <tr>
                    <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Class</th>
                    <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total Students</th>
                    <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Expected</th>
                    <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Collected</th>
                    <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Pending</th>
                    <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Collection %</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-200">
                  <tr v-for="item in feeByClass" :key="item.class" class="hover:bg-gray-50">
                    <td class="px-4 py-3 font-medium">{{ item.class }}</td>
                    <td class="px-4 py-3 text-right">{{ item.students }}</td>
                    <td class="px-4 py-3 text-right">{{ formatCurrency(item.expected) }}</td>
                    <td class="px-4 py-3 text-right text-green-600">{{ formatCurrency(item.collected) }}</td>
                    <td class="px-4 py-3 text-right text-red-600">{{ formatCurrency(item.pending) }}</td>
                    <td class="px-4 py-3 text-right">
                      <Badge :variant="item.percentage >= 90 ? 'success' : item.percentage >= 70 ? 'warning' : 'danger'">
                        {{ item.percentage }}%
                      </Badge>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </TabsItem>
          <TabsItem value="by_type" label="By Fee Type">
            <div class="overflow-x-auto">
              <table class="w-full">
                <thead class="bg-gray-50">
                  <tr>
                    <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fee Type</th>
                    <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Expected</th>
                    <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Collected</th>
                    <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Pending</th>
                    <th class="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Collection %</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-200">
                  <tr v-for="item in feeByType" :key="item.type" class="hover:bg-gray-50">
                    <td class="px-4 py-3 font-medium">{{ item.type }}</td>
                    <td class="px-4 py-3 text-right">{{ formatCurrency(item.expected) }}</td>
                    <td class="px-4 py-3 text-right text-green-600">{{ formatCurrency(item.collected) }}</td>
                    <td class="px-4 py-3 text-right text-red-600">{{ formatCurrency(item.pending) }}</td>
                    <td class="px-4 py-3 text-right">{{ item.percentage }}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </TabsItem>
        </Tabs>
      </Card>

      <!-- Cash Flow Statement -->
      <Card v-if="filters.reportType === 'cash_flow'">
        <template #header>
          <h3 class="text-lg font-semibold">Cash Flow Statement</h3>
        </template>
        <div class="space-y-6">
          <div>
            <h4 class="font-medium mb-3">Operating Activities</h4>
            <div class="space-y-2">
              <div v-for="item in cashFlowData.operating" :key="item.label" class="flex justify-between">
                <span class="text-sm">{{ item.label }}</span>
                <span class="text-sm font-medium" :class="item.amount > 0 ? 'text-green-600' : 'text-red-600'">
                  {{ formatCurrency(item.amount) }}
                </span>
              </div>
              <div class="flex justify-between pt-2 border-t font-medium">
                <span>Net Cash from Operating</span>
                <span :class="netOperating > 0 ? 'text-green-600' : 'text-red-600'">
                  {{ formatCurrency(netOperating) }}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h4 class="font-medium mb-3">Investing Activities</h4>
            <div class="space-y-2">
              <div v-for="item in cashFlowData.investing" :key="item.label" class="flex justify-between">
                <span class="text-sm">{{ item.label }}</span>
                <span class="text-sm font-medium" :class="item.amount > 0 ? 'text-green-600' : 'text-red-600'">
                  {{ formatCurrency(item.amount) }}
                </span>
              </div>
            </div>
          </div>

          <div class="pt-4 border-t">
            <div class="flex justify-between text-lg font-bold">
              <span>Net Change in Cash</span>
              <span :class="netCashChange > 0 ? 'text-green-600' : 'text-red-600'">
                {{ formatCurrency(netCashChange) }}
              </span>
            </div>
          </div>
        </div>
      </Card>
    </div>

    <!-- Charts -->
    <div v-if="filters.reportType" class="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
      <Card>
        <template #header>
          <h3 class="text-lg font-semibold">Trend Analysis</h3>
        </template>
        <div class="h-64">
          <LineChart :data="trendData" />
        </div>
      </Card>

      <Card>
        <template #header>
          <h3 class="text-lg font-semibold">Distribution</h3>
        </template>
        <div class="h-64 flex items-center justify-center text-gray-500">
          <p>Pie Chart Placeholder</p>
        </div>
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import LineChart from '~/components/charts/LineChart.vue'

const { $api } = useApi()
const { showInfo } = useToast()

const breadcrumbs = [
  { label: 'Dashboard', to: '/' },
  { label: 'Finance', to: '/finance' },
  { label: 'Reports', to: '/finance/reports' }
]

const feeReportTab = ref('by_class')

const filters = reactive({
  reportType: 'income',
  startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
  endDate: new Date().toISOString().split('T')[0],
  groupBy: 'monthly'
})

const reportTypes = [
  { value: 'income', label: 'Income Statement' },
  { value: 'expense', label: 'Expense Report' },
  { value: 'fee_collection', label: 'Fee Collection' },
  { value: 'cash_flow', label: 'Cash Flow' },
  { value: 'balance_sheet', label: 'Balance Sheet' },
  { value: 'profit_loss', label: 'Profit & Loss' }
]

const summaryCards = ref([
  {
    label: 'Total Revenue',
    value: 1250000,
    icon: 'mdi:cash-plus',
    bgClass: 'bg-green-100',
    iconClass: 'text-green-600',
    change: '+12%',
    changeType: 'increase'
  },
  {
    label: 'Total Expenses',
    value: 850000,
    icon: 'mdi:cash-minus',
    bgClass: 'bg-red-100',
    iconClass: 'text-red-600',
    change: '+5%',
    changeType: 'increase'
  },
  {
    label: 'Net Income',
    value: 400000,
    icon: 'mdi:cash',
    bgClass: 'bg-blue-100',
    iconClass: 'text-blue-600',
    change: '+25%',
    changeType: 'increase'
  },
  {
    label: 'Cash Balance',
    value: 750000,
    icon: 'mdi:bank',
    bgClass: 'bg-purple-100',
    iconClass: 'text-purple-600'
  }
])

const incomeData = ref([
  { category: 'Tuition Fees', amount: 800000, percentage: 64 },
  { category: 'Admission Fees', amount: 150000, percentage: 12 },
  { category: 'Transport Fees', amount: 120000, percentage: 9.6 },
  { category: 'Lab Fees', amount: 80000, percentage: 6.4 },
  { category: 'Other Fees', amount: 100000, percentage: 8 }
])

const expenseData = ref([
  { category: 'Salaries', budget: 500000, actual: 480000, variance: 20000, percentUsed: 96 },
  { category: 'Utilities', budget: 50000, actual: 45000, variance: 5000, percentUsed: 90 },
  { category: 'Maintenance', budget: 30000, actual: 35000, variance: -5000, percentUsed: 117 },
  { category: 'Supplies', budget: 40000, actual: 38000, variance: 2000, percentUsed: 95 },
  { category: 'Transport', budget: 80000, actual: 75000, variance: 5000, percentUsed: 94 }
])

const feeByClass = ref([
  { class: 'Grade 10', students: 120, expected: 240000, collected: 216000, pending: 24000, percentage: 90 },
  { class: 'Grade 9', students: 115, expected: 230000, collected: 195500, pending: 34500, percentage: 85 },
  { class: 'Grade 8', students: 110, expected: 220000, collected: 176000, pending: 44000, percentage: 80 }
])

const feeByType = ref([
  { type: 'Tuition Fee', expected: 600000, collected: 540000, pending: 60000, percentage: 90 },
  { type: 'Transport Fee', expected: 120000, collected: 96000, pending: 24000, percentage: 80 },
  { type: 'Lab Fee', expected: 80000, collected: 72000, pending: 8000, percentage: 90 }
])

const cashFlowData = ref({
  operating: [
    { label: 'Cash from Fees', amount: 850000 },
    { label: 'Cash from Other Income', amount: 50000 },
    { label: 'Salaries Paid', amount: -480000 },
    { label: 'Utilities Paid', amount: -45000 },
    { label: 'Other Operating Expenses', amount: -150000 }
  ],
  investing: [
    { label: 'Equipment Purchase', amount: -50000 },
    { label: 'Building Improvements', amount: -30000 }
  ]
})

const trendData = ref({
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
  datasets: [
    {
      label: 'Revenue',
      data: [180000, 195000, 210000, 225000, 240000, 250000],
      borderColor: 'rgb(34, 197, 94)',
      backgroundColor: 'rgba(34, 197, 94, 0.1)'
    },
    {
      label: 'Expenses',
      data: [140000, 135000, 145000, 142000, 148000, 150000],
      borderColor: 'rgb(239, 68, 68)',
      backgroundColor: 'rgba(239, 68, 68, 0.1)'
    }
  ]
})

const totalIncome = computed(() => {
  return incomeData.value.reduce((sum, item) => sum + item.amount, 0)
})

const totalBudget = computed(() => {
  return expenseData.value.reduce((sum, item) => sum + item.budget, 0)
})

const totalActual = computed(() => {
  return expenseData.value.reduce((sum, item) => sum + item.actual, 0)
})

const totalVariance = computed(() => {
  return totalBudget.value - totalActual.value
})

const totalPercentUsed = computed(() => {
  return Math.round((totalActual.value / totalBudget.value) * 100)
})

const netOperating = computed(() => {
  return cashFlowData.value.operating.reduce((sum, item) => sum + item.amount, 0)
})

const netInvesting = computed(() => {
  return cashFlowData.value.investing.reduce((sum, item) => sum + item.amount, 0)
})

const netCashChange = computed(() => {
  return netOperating.value + netInvesting.value
})

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount)
}

const generateReport = () => {
  showInfo('Generating report...')
  // Fetch report data based on filters
}

const printReport = () => {
  window.print()
}

const exportReport = () => {
  showInfo('Exporting report to Excel...')
}

watch(() => filters.reportType, () => {
  generateReport()
})
</script>