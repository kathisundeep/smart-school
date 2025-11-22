<template>
  <div>
    <PageHeader title="My Classes" :breadcrumbs="breadcrumbs" />

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <Card
        v-for="classItem in myClasses"
        :key="classItem.id"
        class="hover:shadow-lg transition-shadow cursor-pointer"
        @click="viewClass(classItem)"
      >
        <div class="flex items-start justify-between mb-4">
          <div>
            <h3 class="text-lg font-semibold">{{ classItem.name }} - {{ classItem.section }}</h3>
            <p class="text-sm text-gray-600">{{ classItem.subject }}</p>
          </div>
          <Badge v-if="classItem.isClassTeacher" variant="primary">
            Class Teacher
          </Badge>
        </div>

        <div class="grid grid-cols-3 gap-4 mb-4">
          <div class="text-center">
            <p class="text-2xl font-bold">{{ classItem.studentCount }}</p>
            <p class="text-xs text-gray-600">Students</p>
          </div>
          <div class="text-center">
            <p class="text-2xl font-bold">{{ classItem.periodsPerWeek }}</p>
            <p class="text-xs text-gray-600">Periods/Week</p>
          </div>
          <div class="text-center">
            <p class="text-2xl font-bold">{{ classItem.attendance }}%</p>
            <p class="text-xs text-gray-600">Avg Attendance</p>
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center text-sm">
            <Icon name="mdi:clock-outline" class="mr-2 text-gray-400" />
            <span>{{ classItem.schedule }}</span>
          </div>
          <div class="flex items-center text-sm">
            <Icon name="mdi:map-marker" class="mr-2 text-gray-400" />
            <span>{{ classItem.room }}</span>
          </div>
        </div>

        <div class="mt-4 pt-4 border-t grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" @click.stop="markAttendance(classItem)">
            <Icon name="mdi:clipboard-check" class="mr-1" />
            Attendance
          </Button>
          <Button variant="outline" size="sm" @click.stop="assignHomework(classItem)">
            <Icon name="mdi:book-open" class="mr-1" />
            Homework
          </Button>
        </div>
      </Card>
    </div>

    <!-- Today's Schedule -->
    <Card class="mt-6">
      <template #header>
        <h3 class="text-lg font-semibold">Today's Schedule</h3>
      </template>
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-gray-50">
            <tr>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Class</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Room</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th class="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            <tr v-for="period in todaySchedule" :key="period.id" class="hover:bg-gray-50">
              <td class="px-4 py-3 font-medium">{{ period.time }}</td>
              <td class="px-4 py-3">{{ period.class }} - {{ period.section }}</td>
              <td class="px-4 py-3">{{ period.subject }}</td>
              <td class="px-4 py-3">{{ period.room }}</td>
              <td class="px-4 py-3">
                <Badge :variant="getPeriodStatusVariant(period.status)">
                  {{ period.status }}
                </Badge>
              </td>
              <td class="px-4 py-3">
                <div class="flex space-x-2">
                  <button
                    v-if="period.status === 'upcoming'"
                    @click="startClass(period)"
                    class="text-green-600 hover:text-green-800"
                    title="Start Class"
                  >
                    <Icon name="mdi:play" />
                  </button>
                  <button
                    v-if="period.status === 'ongoing'"
                    @click="endClass(period)"
                    class="text-red-600 hover:text-red-800"
                    title="End Class"
                  >
                    <Icon name="mdi:stop" />
                  </button>
                  <button
                    @click="viewClassDetails(period)"
                    class="text-blue-600 hover:text-blue-800"
                    title="View Details"
                  >
                    <Icon name="mdi:eye" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>

    <!-- Recent Activities -->
    <Card class="mt-6">
      <template #header>
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-semibold">Recent Activities</h3>
          <NuxtLink to="/teacher/activities" class="text-sm text-primary-600 hover:text-primary-700">
            View All
          </NuxtLink>
        </div>
      </template>
      <div class="space-y-4">
        <div v-for="activity in recentActivities" :key="activity.id" class="flex items-start space-x-3">
          <div :class="['p-2 rounded-full', activity.bgClass]">
            <Icon :name="activity.icon" :class="['h-4 w-4', activity.iconClass]" />
          </div>
          <div class="flex-1">
            <p class="text-sm text-gray-900">{{ activity.title }}</p>
            <p class="text-xs text-gray-500 mt-1">{{ activity.time }}</p>
          </div>
        </div>
      </div>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'

const router = useRouter()
const { $api } = useApi()
const { showInfo } = useToast()

const breadcrumbs = [
  { label: 'Teacher Dashboard', to: '/teacher/dashboard' },
  { label: 'My Classes', to: '/teacher/classes' }
]

const myClasses = ref([
  {
    id: 1,
    name: 'Grade 10',
    section: 'A',
    subject: 'Mathematics',
    studentCount: 38,
    periodsPerWeek: 6,
    attendance: 92,
    schedule: 'Mon, Wed, Fri - 9:00 AM',
    room: 'Room 101',
    isClassTeacher: true
  },
  {
    id: 2,
    name: 'Grade 9',
    section: 'B',
    subject: 'Mathematics',
    studentCount: 40,
    periodsPerWeek: 5,
    attendance: 89,
    schedule: 'Tue, Thu - 10:00 AM',
    room: 'Room 102',
    isClassTeacher: false
  },
  {
    id: 3,
    name: 'Grade 8',
    section: 'A',
    subject: 'Mathematics',
    studentCount: 35,
    periodsPerWeek: 5,
    attendance: 90,
    schedule: 'Mon, Wed, Fri - 11:00 AM',
    room: 'Room 103',
    isClassTeacher: false
  }
])

const todaySchedule = ref([
  {
    id: 1,
    time: '09:00 - 09:45',
    class: 'Grade 10',
    section: 'A',
    subject: 'Mathematics',
    room: 'Room 101',
    status: 'completed'
  },
  {
    id: 2,
    time: '10:00 - 10:45',
    class: 'Grade 9',
    section: 'B',
    subject: 'Mathematics',
    room: 'Room 102',
    status: 'ongoing'
  },
  {
    id: 3,
    time: '11:00 - 11:45',
    class: 'Grade 8',
    section: 'A',
    subject: 'Mathematics',
    room: 'Room 103',
    status: 'upcoming'
  },
  {
    id: 4,
    time: '14:00 - 14:45',
    class: 'Grade 10',
    section: 'A',
    subject: 'Mathematics',
    room: 'Room 101',
    status: 'upcoming'
  }
])

const recentActivities = ref([
  {
    id: 1,
    title: 'Marked attendance for Grade 10-A',
    time: '30 minutes ago',
    icon: 'mdi:clipboard-check',
    bgClass: 'bg-green-100',
    iconClass: 'text-green-600'
  },
  {
    id: 2,
    title: 'Assigned homework to Grade 9-B',
    time: '2 hours ago',
    icon: 'mdi:book-open',
    bgClass: 'bg-blue-100',
    iconClass: 'text-blue-600'
  },
  {
    id: 3,
    title: 'Graded test papers for Grade 8-A',
    time: 'Yesterday',
    icon: 'mdi:check-circle',
    bgClass: 'bg-purple-100',
    iconClass: 'text-purple-600'
  },
  {
    id: 4,
    title: 'Updated gradebook for Grade 10-A',
    time: 'Yesterday',
    icon: 'mdi:pencil',
    bgClass: 'bg-orange-100',
    iconClass: 'text-orange-600'
  }
])

const viewClass = (classItem: any) => {
  router.push(`/teacher/classes/${classItem.id}`)
}

const markAttendance = (classItem: any) => {
  router.push(`/teacher/attendance/today?class=${classItem.id}`)
}

const assignHomework = (classItem: any) => {
  router.push(`/teacher/homework/assign?class=${classItem.id}`)
}

const startClass = (period: any) => {
  period.status = 'ongoing'
  showInfo('Class started')
}

const endClass = (period: any) => {
  period.status = 'completed'
  showInfo('Class ended')
}

const viewClassDetails = (period: any) => {
  showInfo(`View details for ${period.class}-${period.section}`)
}

const getPeriodStatusVariant = (status: string) => {
  const variants: Record<string, string> = {
    completed: 'success',
    ongoing: 'warning',
    upcoming: 'secondary'
  }
  return variants[status] || 'secondary'
}
</script>