<template>
  <div>
    <PageHeader title="Study Materials" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <select v-model="selectedSubject" class="input">
            <option value="">All Subjects</option>
            <option v-for="subject in subjects" :key="subject" :value="subject">
              {{ subject }}
            </option>
          </select>
          <select v-model="selectedType" class="input">
            <option value="">All Types</option>
            <option value="notes">Notes</option>
            <option value="videos">Videos</option>
            <option value="assignments">Assignments</option>
            <option value="references">References</option>
          </select>
        </div>
      </template>
    </PageHeader>

    <!-- Quick Stats -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Total Materials</p>
              <p class="text-2xl font-bold">{{ materialStats.total }}</p>
            </div>
            <Icon name="mdi:file-multiple" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Downloaded</p>
              <p class="text-2xl font-bold">{{ materialStats.downloaded }}</p>
            </div>
            <Icon name="mdi:download" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">New This Week</p>
              <p class="text-2xl font-bold">{{ materialStats.newThisWeek }}</p>
            </div>
            <Icon name="mdi:new-box" class="text-3xl text-purple-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Bookmarked</p>
              <p class="text-2xl font-bold">{{ materialStats.bookmarked }}</p>
            </div>
            <Icon name="mdi:bookmark" class="text-3xl text-orange-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Materials List -->
      <div class="lg:col-span-2">
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Study Materials</h3>
          </div>
          <div class="card-body">
            <div class="space-y-4">
              <div 
                v-for="material in filteredMaterials" 
                :key="material.id"
                class="border rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div class="flex items-start space-x-4">
                  <div class="flex-shrink-0">
                    <div 
                      class="h-12 w-12 rounded-lg flex items-center justify-center"
                      :class="getTypeColor(material.type)"
                    >
                      <Icon :name="getTypeIcon(material.type)" class="text-white text-xl" />
                    </div>
                  </div>
                  <div class="flex-1">
                    <div class="flex justify-between items-start">
                      <div>
                        <h4 class="font-semibold">{{ material.title }}</h4>
                        <p class="text-sm text-gray-600">{{ material.subject }} • {{ material.teacher }}</p>
                        <p class="text-xs text-gray-500">{{ material.description }}</p>
                      </div>
                      <div class="flex items-center space-x-2">
                        <button 
                          @click="toggleBookmark(material)"
                          class="btn-icon"
                          :class="material.isBookmarked ? 'text-orange-500' : 'text-gray-400'"
                        >
                          <Icon name="mdi:bookmark" />
                        </button>
                        <span :class="getTypeBadgeClass(material.type)">
                          {{ material.type }}
                        </span>
                      </div>
                    </div>
                    
                    <div class="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                      <span>{{ formatDate(material.uploadedDate) }}</span>
                      <span>{{ material.fileSize }}</span>
                      <span>{{ material.downloads }} downloads</span>
                    </div>
                  </div>
                </div>

                <div class="mt-3 flex justify-between items-center">
                  <div class="flex space-x-2">
                    <button @click="viewMaterial(material)" class="btn-secondary btn-sm">
                      <Icon name="mdi:eye" class="mr-1" />
                      View
                    </button>
                    <button @click="downloadMaterial(material)" class="btn-primary btn-sm">
                      <Icon name="mdi:download" class="mr-1" />
                      Download
                    </button>
                  </div>
                  <div v-if="material.isNew" class="badge badge-green text-xs">
                    New
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- Recent Downloads -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Recent Downloads</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="download in recentDownloads" :key="download.id" class="flex items-center space-x-3">
                <div 
                  class="h-8 w-8 rounded flex items-center justify-center flex-shrink-0"
                  :class="getTypeColor(download.type)"
                >
                  <Icon :name="getTypeIcon(download.type)" class="text-white text-sm" />
                </div>
                <div class="flex-1 min-w-0">
                  <p class="font-medium text-sm truncate">{{ download.title }}</p>
                  <p class="text-xs text-gray-600">{{ download.subject }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Bookmarked Materials -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Bookmarked</h3>
          </div>
          <div class="card-body">
            <div class="space-y-2">
              <div v-for="bookmark in bookmarkedMaterials" :key="bookmark.id" class="text-sm">
                <p class="font-medium">{{ bookmark.title }}</p>
                <p class="text-xs text-gray-600">{{ bookmark.subject }}</p>
                <button @click="viewMaterial(bookmark)" class="text-blue-600 text-xs mt-1">
                  Open →
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick Links -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Quick Links</h3>
          </div>
          <div class="card-body space-y-2">
            <a href="#" class="flex items-center space-x-2 text-blue-600 hover:text-blue-800">
              <Icon name="mdi:video-library" />
              <span class="text-sm">Video Library</span>
            </a>
            <a href="#" class="flex items-center space-x-2 text-blue-600 hover:text-blue-800">
              <Icon name="mdi:file-pdf-box" />
              <span class="text-sm">E-books</span>
            </a>
            <a href="#" class="flex items-center space-x-2 text-blue-600 hover:text-blue-800">
              <Icon name="mdi:web" />
              <span class="text-sm">Online Resources</span>
            </a>
            <a href="#" class="flex items-center space-x-2 text-blue-600 hover:text-blue-800">
              <Icon name="mdi:school" />
              <span class="text-sm">Study Groups</span>
            </a>
          </div>
        </div>

        <!-- Study Tips -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Study Tips</h3>
          </div>
          <div class="card-body">
            <div class="space-y-2 text-sm">
              <div class="flex items-start space-x-2">
                <Icon name="mdi:lightbulb" class="text-yellow-500 mt-0.5 flex-shrink-0" />
                <span>Download materials for offline study</span>
              </div>
              <div class="flex items-start space-x-2">
                <Icon name="mdi:lightbulb" class="text-yellow-500 mt-0.5 flex-shrink-0" />
                <span>Bookmark important resources</span>
              </div>
              <div class="flex items-start space-x-2">
                <Icon name="mdi:lightbulb" class="text-yellow-500 mt-0.5 flex-shrink-0" />
                <span>Check for new materials regularly</span>
              </div>
              <div class="flex items-start space-x-2">
                <Icon name="mdi:lightbulb" class="text-yellow-500 mt-0.5 flex-shrink-0" />
                <span>Use video materials for difficult topics</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const { $api } = useApi()
const { showSuccess } = useToast()

const breadcrumbs = [
  { label: 'Student Portal', to: '/student/dashboard' },
  { label: 'Study Materials', to: '/student/materials' }
]

const selectedSubject = ref('')
const selectedType = ref('')
const materials = ref([])
const recentDownloads = ref([])
const bookmarkedMaterials = ref([])

const subjects = ['Mathematics', 'Science', 'English', 'History', 'Geography']

const materialStats = ref({
  total: 156,
  downloaded: 42,
  newThisWeek: 8,
  bookmarked: 15
})

const filteredMaterials = computed(() => {
  return materials.value.filter(material => {
    const matchesSubject = !selectedSubject.value || material.subject === selectedSubject.value
    const matchesType = !selectedType.value || material.type === selectedType.value
    return matchesSubject && matchesType
  })
})

const getTypeIcon = (type) => {
  const icons = {
    notes: 'mdi:file-document',
    videos: 'mdi:play-circle',
    assignments: 'mdi:clipboard-text',
    references: 'mdi:book-open'
  }
  return icons[type] || 'mdi:file'
}

const getTypeColor = (type) => {
  const colors = {
    notes: 'bg-blue-500',
    videos: 'bg-red-500',
    assignments: 'bg-green-500',
    references: 'bg-purple-500'
  }
  return colors[type] || 'bg-gray-500'
}

const getTypeBadgeClass = (type) => {
  const classes = {
    notes: 'badge badge-blue',
    videos: 'badge badge-red',
    assignments: 'badge badge-green',
    references: 'badge badge-purple'
  }
  return classes[type] || 'badge badge-gray'
}

const toggleBookmark = (material) => {
  material.isBookmarked = !material.isBookmarked
  showSuccess(material.isBookmarked ? 'Bookmarked!' : 'Removed from bookmarks')
}

const viewMaterial = (material) => {
  console.log('View material:', material)
  showSuccess(`Opening ${material.title}...`)
}

const downloadMaterial = (material) => {
  material.downloads++
  showSuccess(`Downloading ${material.title}...`)
}

onMounted(() => {
  // Mock data
  materials.value = [
    {
      id: 1,
      title: 'Algebra Fundamentals',
      subject: 'Mathematics',
      teacher: 'Mr. John Smith',
      description: 'Complete notes on algebraic expressions and equations',
      type: 'notes',
      uploadedDate: '2024-12-20',
      fileSize: '2.5 MB',
      downloads: 45,
      isBookmarked: false,
      isNew: true
    },
    {
      id: 2,
      title: 'Photosynthesis Process',
      subject: 'Science',
      teacher: 'Dr. Emily Brown',
      description: 'Video explanation of photosynthesis in plants',
      type: 'videos',
      uploadedDate: '2024-12-18',
      fileSize: '125 MB',
      downloads: 32,
      isBookmarked: true,
      isNew: false
    },
    {
      id: 3,
      title: 'Shakespeare Analysis Assignment',
      subject: 'English',
      teacher: 'Ms. Lisa Davis',
      description: 'Assignment on themes in Macbeth',
      type: 'assignments',
      uploadedDate: '2024-12-15',
      fileSize: '1.2 MB',
      downloads: 28,
      isBookmarked: false,
      isNew: false
    }
  ]
  
  recentDownloads.value = [
    { id: 1, title: 'Chemistry Lab Manual', subject: 'Science', type: 'notes' },
    { id: 2, title: 'History Timeline', subject: 'History', type: 'references' },
    { id: 3, title: 'Math Practice Problems', subject: 'Mathematics', type: 'assignments' }
  ]
  
  bookmarkedMaterials.value = [
    { id: 1, title: 'Physics Formulas', subject: 'Science' },
    { id: 2, title: 'Grammar Rules', subject: 'English' }
  ]
})
</script>