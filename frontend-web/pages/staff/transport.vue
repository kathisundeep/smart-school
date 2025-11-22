<template>
  <div>
    <PageHeader title="Transport Management" :breadcrumbs="breadcrumbs" />

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Total Buses</p>
              <p class="text-2xl font-bold">{{ transportStats.totalBuses }}</p>
            </div>
            <Icon name="mdi:bus" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Active Routes</p>
              <p class="text-2xl font-bold">{{ transportStats.activeRoutes }}</p>
            </div>
            <Icon name="mdi:map-marker-path" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Students Transported</p>
              <p class="text-2xl font-bold">{{ transportStats.studentsTransported }}</p>
            </div>
            <Icon name="mdi:account-group" class="text-3xl text-purple-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Maintenance Due</p>
              <p class="text-2xl font-bold text-red-600">{{ transportStats.maintenanceDue }}</p>
            </div>
            <Icon name="mdi:wrench" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Bus Management -->
      <div class="card">
        <div class="card-header">
          <h3 class="text-lg font-semibold">Bus Fleet</h3>
        </div>
        <div class="card-body">
          <div class="space-y-4">
            <div v-for="bus in buses" :key="bus.id" class="border rounded-lg p-4">
              <div class="flex justify-between items-start mb-2">
                <div>
                  <h4 class="font-semibold">{{ bus.number }}</h4>
                  <p class="text-sm text-gray-600">{{ bus.route }}</p>
                </div>
                <span :class="getBusStatusClass(bus.status)">{{ bus.status }}</span>
              </div>
              <div class="grid grid-cols-3 gap-2 text-sm">
                <div>
                  <p class="text-gray-500">Capacity</p>
                  <p class="font-medium">{{ bus.capacity }} seats</p>
                </div>
                <div>
                  <p class="text-gray-500">Driver</p>
                  <p class="font-medium">{{ bus.driver }}</p>
                </div>
                <div>
                  <p class="text-gray-500">Last Service</p>
                  <p class="font-medium">{{ formatDate(bus.lastService) }}</p>
                </div>
              </div>
              <div class="mt-2 flex space-x-2">
                <button @click="trackBus(bus)" class="btn-secondary btn-sm">
                  <Icon name="mdi:map-marker" class="mr-1" />
                  Track
                </button>
                <button @click="scheduleMaintenance(bus)" class="btn-secondary btn-sm">
                  <Icon name="mdi:wrench" class="mr-1" />
                  Maintenance
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Route Management -->
      <div class="card">
        <div class="card-header">
          <h3 class="text-lg font-semibold">Routes</h3>
        </div>
        <div class="card-body">
          <div class="space-y-4">
            <div v-for="route in routes" :key="route.id" class="border rounded-lg p-4">
              <div class="flex justify-between items-start mb-2">
                <div>
                  <h4 class="font-semibold">{{ route.name }}</h4>
                  <p class="text-sm text-gray-600">{{ route.description }}</p>
                </div>
                <span class="text-sm font-medium">{{ route.students }} students</span>
              </div>
              <div class="text-sm text-gray-600 mb-2">
                <p>Stops: {{ route.stops.join(' → ') }}</p>
              </div>
              <div class="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p class="text-gray-500">Distance</p>
                  <p class="font-medium">{{ route.distance }} km</p>
                </div>
                <div>
                  <p class="text-gray-500">Duration</p>
                  <p class="font-medium">{{ route.duration }} min</p>
                </div>
              </div>
              <div class="mt-2">
                <button @click="viewRouteDetails(route)" class="btn-secondary btn-sm">
                  View Details
                </button>
              </div>
            </div>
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
  { label: 'Transport Management', to: '/staff/transport' }
]

const transportStats = ref({
  totalBuses: 12,
  activeRoutes: 8,
  studentsTransported: 450,
  maintenanceDue: 3
})

const buses = ref([])
const routes = ref([])

const getBusStatusClass = (status) => {
  const classes = {
    active: 'badge badge-green',
    maintenance: 'badge badge-yellow',
    inactive: 'badge badge-red'
  }
  return classes[status] || 'badge badge-gray'
}

const trackBus = (bus) => {
  showSuccess(`Tracking ${bus.number}...`)
}

const scheduleMaintenance = (bus) => {
  showSuccess(`Maintenance scheduled for ${bus.number}`)
}

const viewRouteDetails = (route) => {
  console.log('View route:', route)
}

onMounted(() => {
  buses.value = [
    {
      id: 1,
      number: 'BUS-001',
      route: 'Route A - North Campus',
      capacity: 45,
      driver: 'John Smith',
      status: 'active',
      lastService: '2024-12-15'
    },
    {
      id: 2,
      number: 'BUS-002',
      route: 'Route B - South Campus',
      capacity: 50,
      driver: 'Mike Johnson',
      status: 'maintenance',
      lastService: '2024-11-20'
    }
  ]
  
  routes.value = [
    {
      id: 1,
      name: 'Route A',
      description: 'North Campus Route',
      students: 42,
      distance: 15,
      duration: 45,
      stops: ['Main Gate', 'City Center', 'North Park', 'School']
    },
    {
      id: 2,
      name: 'Route B',
      description: 'South Campus Route',
      students: 38,
      distance: 12,
      duration: 35,
      stops: ['South Mall', 'Hospital', 'Library', 'School']
    }
  ]
})
</script>