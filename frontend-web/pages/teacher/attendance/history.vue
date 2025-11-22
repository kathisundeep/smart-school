<template>
  <div>
    <PageHeader title="Attendance History" :breadcrumbs="breadcrumbs">
      <template #actions>
        <Button variant="primary" @click="exportAttendance">
          <Icon name="mdi:download" class="mr-2" />
          Export
        </Button>
      </template>
    </PageHeader>

    <!-- Filters -->
    <Card class="mb-6">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Select
          v-model="filters.class"
          label="Class"
          :options="classOptions"
          @change="onClassChange"
        />
        <Select
          v-model="filters.section"
          label="Section"
          :options="sectionOptions"
          :disabled="!filters.class"
          @change="fetchAttendance"
        />
        <Input
          v-model="filters.startDate"
          type="date"
          label="From Date"
          @change="fetchAttendance"
        />
        <Input
          v-model="filters.endDate"
          type="date"
          label="To Date"
          @change="fetchAttendance"
        />
      </div>
    </Card>

    <!-- Summary Stats -->
    <div v-if="attendanceData.length > 0" class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <Card>
        <div class="text-center">
          <p class="text-sm text-gray-600">Total Days</p>
          <p class="text-2xl font-bold">{{ totalDays }}</p>
        </div>
      </Card>
      <Card>
        <div class="text-center">
          <p class="text-sm text-gray-600">Average Attendance</p>
          <p class="text-2xl font-bold text-green-600">{{ averageAttendance }}%</p>
        </div>
      </Card>
      <Card>
        <div class="text-center">
          <p class="text-sm text-gray-600">Highest Attendance</p>
          <p class="text-2xl font-bold text-blue-600">{{ highestAttendance }}%</p>
        </div>
      </Card>
      <Card>
        <div class="text-center">
          <p class="text-sm text-gray-600">Lowest Attendance</p>
          <p class="text-2xl font-bold text-red-600">{{ lowestAttendance }}%</p>
        </div>
      </Card>
    </div>

    <!-- Attendance Table -->
    <Card v-if="attendanceData.length > 0">
      <Tabs v-model="viewMode">
        <TabsItem value="daily" label="Daily View">
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Total</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Present</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Absent</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Late</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Percentage</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200">
                <tr v-for="record in attendanceData" :key="record.date" class="hover:bg-gray-50">
                  <td class="px-4 py-3 font-medium">{{ formatDate(record.date) }}</td>
                  <td class="px-4 py-3 text-center">{{ record.total }}</td>
                  <td class="px-4 py-3 text-center text-green-600">{{ record.present }}</td>
                  <td class="px-4 py-3 text-center text-red-600">{{ record.absent }}</td>
                  <td class="px-4 py-3 text-center text-yellow-600">{{ record.late }}</td>
                  <td class="px-4 py-3 text-center">
                    <Badge :variant="getPercentageVariant(record.percentage)">
                      {{ record.percentage }}%
                    </Badge>
                  </td>
                  <td class="px-4 py-3 text-center">
                    <button
                      @click="viewDetails(record)"
                      class="text-blue-600 hover:text-blue-800"
                      title="View Details"
                    >
                      <Icon name="mdi:eye" />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </TabsItem>

        <TabsItem value="student" label="Student View">
          <div class="overflow-x-auto">
            <table class="w-full">
              <thead class="bg-gray-50">
                <tr>
                  <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase sticky left-0 bg-gray-50 z-10">
                    Student
                  </th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Total Days</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Present</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Absent</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Late</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Percentage</th>
                  <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Remarks</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-200">
                <tr v-for="student in studentAttendance" :key="student.id" class="hover:bg-gray-50">
                  <td class="px-4 py-3 sticky left-0 bg-white z-10">
                    <div class="flex items-center">
                      <img
                        :src="student.avatar || '/default-profile.png'"
                        :alt="student.name"
                        class="h-8 w-8 rounded-full mr-2"
                      />
                      <div>
                        <p class="font-medium">{{ student.name }}</p>
                        <p class="text-xs text-gray-500">{{ student.rollNumber }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="px-4 py-3 text-center">{{ student.totalDays }}</td>
                  <td class="px-4 py-3 text-center text-green-600">{{ student.present }}</td>
                  <td class="px-4 py-3 text-center text-red-600">{{ student.absent }}</td>
                  <td class="px-4 py-3 text-center text-yellow-600">{{ student.late }}</td>
                  <td class="px-4 py-3 text-center">
                    <Badge :variant="getPercentageVariant(student.percentage)">
                      {{ student.percentage }}%
                    </Badge>
                  </td>
                  <td class="px-4 py-3 text-center">
                    <button
                      @click="viewStudentDetails(student)"
                      class="text-blue-600 hover:text-blue-800"
                      title="View Details"
                    >
                      <Icon name="mdi:eye" />
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </TabsItem>

        <TabsItem value="chart" label="Chart View">
          <div class="h-96">
            <LineChart :data="chartData" />
          </div>
        </TabsItem>
      </Tabs>
    </Card>

    <!-- Empty State -->
    <div v-else-if="filters.class && filters.section" class="text-center py-12">
      <Icon name="mdi:calendar-blank" class="text-6xl text-gray-400 mb-4" />
      <p class="text-gray-500">No attendance data found for selected criteria</p>
    </div>

    <!-- Details Modal -->
    <Modal v-model:show="showDetailsModal" title="Attendance Details" size="xl">
      <div v-if="selectedRecord">
        <div class="mb-4">
          <h3 class="font-semibold">{{ formatDate(selectedRecord.date) }}</h3>
          <p class="text-sm text-gray-600">{{ selectedClass }} - Section {{ selectedSection }}</p>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Remark</th>
                <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Marked By</th>
                <th class="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Time</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-200">
              <tr v-for="detail in selectedRecord.details" :key="detail.studentId">
                <td class="px-4 py-3">
                  <div class="flex items-center">
                    <img
                      :src="detail.avatar || '/default-profile.png'"
                      :alt="detail.name"
                      class="h-8 w-8 rounded-full mr-2"
                    />
                    <div>
                      <p class="font-medium">{{ detail.name }}</p>
                      <p class="text-xs text-gray-500">{{ detail.rollNumber }}</p>
                    </div>
                  </div>
                </td>
                <td class="px-4 py-3 text-center">
                  <Badge :variant="getStatusVariant(detail.status)">
                    {{ detail.status }}
                  </Badge>
                </td>
                <td class="px-4 py-3 text-sm">{{ detail.remark || '-' }}</td>
                <td class="px-4 py-3 text-center text-sm">{{ detail.markedBy }}</td>
                <td class="px-4 py-3 text-center text-sm">{{ detail.time }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'
import LineChart from '~/components/charts/LineChart.vue'

const { $api } = useApi()
const { showInfo } = useToast()

const breadcrumbs = [
  { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
  { label: 'Attendance', to: '/teacher/attendance' },
  { label: 'History', to: '/teacher/attendance/history' }
]

const viewMode = ref('daily')
const showDetailsModal = ref(false)
const selectedRecord = ref<any>(null)

const filters = ref({
  class: '',
  section: '',
  startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0],
  endDate: new Date().toISOString().split('T')[0]
})

// Mock data
const classOptions = [
  { value: '1', label: 'Grade 10' },
  { value: '2', label: 'Grade 9' },
  { value: '3', label: 'Grade 8' }
]

const sectionOptions = computed(() => {
  if (!filters.value.class) return []
  return [
    { value: '1', label: 'Section A' },
    { value: '2', label: 'Section B' },
    { value: '3', label: 'Section C' }
  ]
})

const attendanceData = ref([
  {
    date: new Date('2024-01-15'),
    total: 38,
    present: 35,
    absent: 2,
    late: 1,
    percentage: 92
  },
  {
    date: new Date('2024-01-14'),
    total: 38,
    present: 36,
    absent: 1,
    late: 1,
    percentage: 95
  },
  {
    date: new Date('2024-01-13'),
    total: 38,
    present: 33,
    absent: 4,
    late: 1,
    percentage: 87
  }
])

const studentAttendance = ref([
  {
    id: 1,
    name: 'John Doe',
    rollNumber: 'R001',
    totalDays: 20,
    present: 18,
    absent: 1,
    late: 1,
    percentage: 90
  },
  {
    id: 2,
    name: 'Jane Smith',
    rollNumber: 'R002',
    totalDays: 20,
    present: 19,
    absent: 0,
    late: 1,
    percentage: 95
  },
  {
    id: 3,
    name: 'Mike Johnson',
    rollNumber: 'R003',
    totalDays: 20,
    present: 16,
    absent: 3,
    late: 1,
    percentage: 80
  }
])

const selectedClass = computed(() => {
  return classOptions.find(c => c.value === filters.value.class)?.label
})

const selectedSection = computed(() => {
  return sectionOptions.value.find(s => s.value === filters.value.section)?.label
})

const totalDays = computed(() => attendanceData.value.length)

const averageAttendance = computed(() => {
  if (attendanceData.value.length === 0) return 0
  const sum = attendanceData.value.reduce((acc, record) => acc + record.percentage, 0)
  return Math.round(sum / attendanceData.value.length)
})

const highestAttendance = computed(() => {
  if (attendanceData.value.length === 0) return 0
  return Math.max(...attendanceData.value.map(r => r.percentage))
})

const lowestAttendance = computed(() => {
  if (attendanceData.value.length === 0) return 0
  return Math.min(...attendanceData.value.map(r => r.percentage))
})

const chartData = computed(() => ({
  labels: attendanceData.value.map(r => formatDate(r.date, 'MMM DD')),
  datasets: [
    {
      label: 'Attendance %',
      data: attendanceData.value.map(r => r.percentage),
      borderColor: 'rgb(59, 130, 246)',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      tension: 0.4
    }
  ]
}))

const onClassChange = () => {
  filters.value.section = ''
  attendanceData.value = []
  studentAttendance.value = []
}

const fetchAttendance = () => {
  if (!filters.value.class || !filters.value.section) return
  
  // Simulate fetching attendance data
  showInfo('Fetching attendance data...')
}

const viewDetails = (record: any) => {
  selectedRecord.value = {
    ...record,
    details: [
      {
        studentId: 1,
        name: 'John Doe',
        rollNumber: 'R001',
        status: 'present',
        remark: '',
        markedBy: 'Mr. Smith',
        time: '09:15 AM'
      },
      {
        studentId: 2,
        name: 'Jane Smith',
        rollNumber: 'R002',
        status: 'present',
        remark: '',
        markedBy: 'Mr. Smith',
        time: '09:15 AM'
      },
      {
        studentId: 3,
        name: 'Mike Johnson',
        rollNumber: 'R003',
        status: 'absent',
        remark: 'Sick leave',
        markedBy: 'Mr. Smith',
        time: '09:15 AM'
      }
    ]
  }
  showDetailsModal.value = true
}

const viewStudentDetails = (student: any) => {
  showInfo(`View details for ${student.name}`)
}

const exportAttendance = () => {
  showInfo('Exporting attendance data...')
}

const getPercentageVariant = (percentage: number) => {
  if (percentage >= 90) return 'success'
  if (percentage >= 75) return 'warning'
  return 'danger'
}

const getStatusVariant = (status: string) => {
  const variants: Record<string, string> = {
    present: 'success',
    absent: 'danger',
    late: 'warning'
  }
  return variants[status] || 'secondary'
}
</script>