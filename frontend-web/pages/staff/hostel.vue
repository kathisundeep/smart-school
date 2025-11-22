<template>
  <div>
    <PageHeader title="Hostel Management" :breadcrumbs="breadcrumbs" />

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Total Rooms</p>
              <p class="text-2xl font-bold">{{ hostelStats.totalRooms }}</p>
            </div>
            <Icon name="mdi:home" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Occupied</p>
              <p class="text-2xl font-bold text-green-600">{{ hostelStats.occupied }}</p>
            </div>
            <Icon name="mdi:account-check" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Available</p>
              <p class="text-2xl font-bold text-purple-600">{{ hostelStats.available }}</p>
            </div>
            <Icon name="mdi:home-plus" class="text-3xl text-purple-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Maintenance</p>
              <p class="text-2xl font-bold text-red-600">{{ hostelStats.maintenance }}</p>
            </div>
            <Icon name="mdi:wrench" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Room Management -->
      <div class="card">
        <div class="card-header">
          <h3 class="text-lg font-semibold">Room Management</h3>
        </div>
        <div class="card-body">
          <div class="space-y-4">
            <div v-for="room in rooms" :key="room.id" class="border rounded-lg p-4">
              <div class="flex justify-between items-start mb-2">
                <div>
                  <h4 class="font-semibold">{{ room.number }}</h4>
                  <p class="text-sm text-gray-600">{{ room.block }} - Floor {{ room.floor }}</p>
                </div>
                <span :class="getRoomStatusClass(room.status)">{{ room.status }}</span>
              </div>
              <div class="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p class="text-gray-500">Type</p>
                  <p class="font-medium">{{ room.type }}</p>
                </div>
                <div>
                  <p class="text-gray-500">Capacity</p>
                  <p class="font-medium">{{ room.currentOccupancy }}/{{ room.capacity }}</p>
                </div>
              </div>
              <div v-if="room.students.length > 0" class="mt-2">
                <p class="text-sm text-gray-600 mb-1">Students:</p>
                <div class="space-y-1">
                  <div v-for="student in room.students" :key="student.id" class="text-sm">
                    {{ student.name }} ({{ student.class }})
                  </div>
                </div>
              </div>
              <div class="mt-2 flex space-x-2">
                <button @click="viewRoomDetails(room)" class="btn-secondary btn-sm">
                  View Details
                </button>
                <button v-if="room.status === 'available'" @click="assignRoom(room)" class="btn-primary btn-sm">
                  Assign
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Student Requests -->
      <div class="card">
        <div class="card-header">
          <h3 class="text-lg font-semibold">Accommodation Requests</h3>
        </div>
        <div class="card-body">
          <div class="space-y-4">
            <div v-for="request in requests" :key="request.id" class="border rounded-lg p-4">
              <div class="flex justify-between items-start mb-2">
                <div>
                  <h4 class="font-semibold">{{ request.studentName }}</h4>
                  <p class="text-sm text-gray-600">{{ request.class }} - Roll No: {{ request.rollNumber }}</p>
                </div>
                <span :class="getRequestStatusClass(request.status)">{{ request.status }}</span>
              </div>
              <div class="text-sm text-gray-700 mb-2">
                <p><strong>Preferred Room Type:</strong> {{ request.roomType }}</p>
                <p><strong>Reason:</strong> {{ request.reason }}</p>
              </div>
              <div class="text-xs text-gray-500 mb-2">
                Applied: {{ formatDate(request.appliedDate) }}
              </div>
              <div class="flex space-x-2">
                <button v-if="request.status === 'pending'" @click="approveRequest(request)" class="btn-primary btn-sm">
                  Approve
                </button>
                <button v-if="request.status === 'pending'" @click="rejectRequest(request)" class="btn-secondary btn-sm">
                  Reject
                </button>
                <button @click="viewRequestDetails(request)" class="btn-secondary btn-sm">
                  View Details
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Hostel Facilities -->
    <div class="card mt-6">
      <div class="card-header">
        <h3 class="text-lg font-semibold">Hostel Facilities</h3>
      </div>
      <div class="card-body">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div v-for="facility in facilities" :key="facility.id" class="text-center p-4 border rounded-lg">
            <Icon :name="facility.icon" class="text-4xl text-blue-500 mb-2" />
            <h4 class="font-medium">{{ facility.name }}</h4>
            <p class="text-sm text-gray-600">{{ facility.description }}</p>
            <p class="text-xs mt-1" :class="facility.status === 'active' ? 'text-green-600' : 'text-red-600'">
              {{ facility.status }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const { showSuccess } = useToast()

const breadcrumbs = [
  { label: 'Staff Portal', to: '/staff/dashboard' },
  { label: 'Hostel Management', to: '/staff/hostel' }
]

const hostelStats = ref({
  totalRooms: 85,
  occupied: 68,
  available: 15,
  maintenance: 2
})

const rooms = ref([])
const requests = ref([])
const facilities = ref([])

const getRoomStatusClass = (status) => {
  const classes = {
    occupied: 'badge badge-red',
    available: 'badge badge-green',
    maintenance: 'badge badge-yellow'
  }
  return classes[status] || 'badge badge-gray'
}

const getRequestStatusClass = (status) => {
  const classes = {
    pending: 'badge badge-yellow',
    approved: 'badge badge-green',
    rejected: 'badge badge-red'
  }
  return classes[status] || 'badge badge-gray'
}

const viewRoomDetails = (room) => {
  console.log('View room:', room)
}

const assignRoom = (room) => {
  showSuccess(`Room ${room.number} assignment initiated`)
}

const approveRequest = (request) => {
  request.status = 'approved'
  showSuccess(`Request approved for ${request.studentName}`)
}

const rejectRequest = (request) => {
  request.status = 'rejected'
  showSuccess(`Request rejected for ${request.studentName}`)
}

const viewRequestDetails = (request) => {
  console.log('View request:', request)
}

onMounted(() => {
  rooms.value = [
    {
      id: 1,
      number: 'A-101',
      block: 'Block A',
      floor: 1,
      type: 'Double Occupancy',
      capacity: 2,
      currentOccupancy: 2,
      status: 'occupied',
      students: [
        { id: 1, name: 'John Doe', class: '10-A' },
        { id: 2, name: 'Mike Smith', class: '10-B' }
      ]
    },
    {
      id: 2,
      number: 'A-102',
      block: 'Block A',
      floor: 1,
      type: 'Single Occupancy',
      capacity: 1,
      currentOccupancy: 0,
      status: 'available',
      students: []
    }
  ]
  
  requests.value = [
    {
      id: 1,
      studentName: 'Alice Johnson',
      class: '11-A',
      rollNumber: '1101',
      roomType: 'Single Occupancy',
      reason: 'Need quiet environment for studies',
      status: 'pending',
      appliedDate: '2024-12-20'
    },
    {
      id: 2,
      studentName: 'Bob Wilson',
      class: '12-B',
      rollNumber: '1202',
      roomType: 'Double Occupancy',
      reason: 'Want to share room with classmate',
      status: 'approved',
      appliedDate: '2024-12-18'
    }
  ]
  
  facilities.value = [
    { id: 1, name: 'Wi-Fi', description: 'High-speed internet', icon: 'mdi:wifi', status: 'active' },
    { id: 2, name: 'Laundry', description: 'Washing machines', icon: 'mdi:washing-machine', status: 'active' },
    { id: 3, name: 'Gym', description: 'Fitness equipment', icon: 'mdi:dumbbell', status: 'maintenance' },
    { id: 4, name: 'Library', description: 'Study area', icon: 'mdi:library', status: 'active' }
  ]
})
</script>