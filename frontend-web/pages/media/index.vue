<template>
  <div class="container mx-auto px-4 py-8">
    <div class="bg-white rounded-lg shadow-lg p-6">
      <div class="flex justify-between items-center mb-6">
        <h1 class="text-2xl font-bold text-gray-800">
          <Icon name="ic:baseline-photo-library" class="mr-2 text-blue-600" />
          Media Gallery
        </h1>
        <div class="flex space-x-2">
          <button
            @click="showUploadModal = true"
            class="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 flex items-center"
          >
            <Icon name="ic:baseline-cloud-upload" class="mr-2" />
            Upload Media
          </button>
          <button
            @click="showCreateFolderModal = true"
            class="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 flex items-center"
          >
            <Icon name="ic:baseline-create-new-folder" class="mr-2" />
            New Folder
          </button>
          <NuxtLink
            to="/media/albums"
            class="bg-purple-500 text-white px-4 py-2 rounded-lg hover:bg-purple-600 flex items-center"
          >
            <Icon name="ic:baseline-photo-album" class="mr-2" />
            Albums
          </NuxtLink>
        </div>
      </div>

      <!-- Breadcrumbs and View Controls -->
      <div class="flex justify-between items-center mb-6">
        <nav class="flex items-center space-x-2 text-sm">
          <button
            @click="navigateToFolder(null)"
            class="text-blue-500 hover:text-blue-700"
          >
            <Icon name="ic:baseline-home" class="mr-1" />
            Home
          </button>
          <template v-for="folder in breadcrumbs" :key="folder.id">
            <Icon name="ic:baseline-chevron-right" class="text-gray-400" />
            <button
              @click="navigateToFolder(folder.id)"
              class="text-blue-500 hover:text-blue-700"
            >
              {{ folder.name }}
            </button>
          </template>
        </nav>

        <div class="flex items-center space-x-4">
          <div class="flex border rounded-lg">
            <button
              @click="viewMode = 'grid'"
              :class="viewMode === 'grid' ? 'bg-blue-500 text-white' : 'bg-white text-gray-700'"
              class="px-3 py-1 rounded-l-lg"
            >
              <Icon name="ic:baseline-grid-view" />
            </button>
            <button
              @click="viewMode = 'list'"
              :class="viewMode === 'list' ? 'bg-blue-500 text-white' : 'bg-white text-gray-700'"
              class="px-3 py-1 rounded-r-lg"
            >
              <Icon name="ic:baseline-list" />
            </button>
          </div>

          <select
            v-model="filters.type"
            @change="fetchMedia"
            class="border border-gray-300 rounded-lg px-3 py-1"
          >
            <option value="">All Types</option>
            <option value="image">Images</option>
            <option value="video">Videos</option>
            <option value="document">Documents</option>
          </select>

          <input
            v-model="searchQuery"
            @input="debouncedSearch"
            placeholder="Search media..."
            class="border border-gray-300 rounded-lg px-3 py-1"
          />
        </div>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="flex justify-center py-8">
        <Icon name="eos-icons:loading" class="text-4xl text-blue-500" />
      </div>

      <!-- Empty State -->
      <div v-else-if="folders.length === 0 && mediaFiles.length === 0" class="text-center py-12">
        <Icon name="ic:baseline-folder-open" class="text-6xl text-gray-400 mb-4" />
        <p class="text-gray-500 mb-4">No media files or folders found</p>
        <button
          @click="showUploadModal = true"
          class="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
        >
          Upload Your First Media
        </button>
      </div>

      <!-- Content -->
      <div v-else>
        <!-- Folders -->
        <div v-if="folders.length > 0" class="mb-6">
          <h2 class="text-lg font-semibold mb-3 flex items-center">
            <Icon name="ic:baseline-folder" class="mr-2 text-yellow-500" />
            Folders
          </h2>
          <div :class="viewMode === 'grid' ? 'grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4' : 'space-y-2'">
            <div
              v-for="folder in folders"
              :key="folder.id"
              @click="navigateToFolder(folder.id)"
              @contextmenu.prevent="showFolderContextMenu($event, folder)"
              class="cursor-pointer hover:bg-gray-50 p-3 rounded-lg border group"
            >
              <div class="flex items-center">
                <Icon name="ic:baseline-folder" class="text-3xl text-yellow-500 mr-2" />
                <div>
                  <p class="font-medium text-gray-800 truncate">{{ folder.name }}</p>
                  <p class="text-xs text-gray-500">{{ folder.files?.length || 0 }} files</p>
                </div>
              </div>
              <div class="opacity-0 group-hover:opacity-100 transition-opacity flex justify-end mt-2">
                <button
                  @click.stop="showFolderActions(folder)"
                  class="text-gray-500 hover:text-gray-700"
                >
                  <Icon name="ic:baseline-more-vert" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Media Files -->
        <div v-if="mediaFiles.length > 0">
          <h2 class="text-lg font-semibold mb-3 flex items-center">
            <Icon name="ic:baseline-photo-library" class="mr-2 text-blue-500" />
            Media Files
          </h2>
          
          <!-- Grid View -->
          <div v-if="viewMode === 'grid'" class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div
              v-for="media in mediaFiles"
              :key="media.id"
              @click="openMediaViewer(media)"
              @contextmenu.prevent="showMediaContextMenu($event, media)"
              class="cursor-pointer group border rounded-lg overflow-hidden hover:shadow-md transition-shadow"
            >
              <!-- Image Thumbnail -->
              <div v-if="media.type === 'image'" class="aspect-square bg-gray-100">
                <img
                  :src="media.thumbnailUrl || media.url"
                  :alt="media.title || media.originalName"
                  class="w-full h-full object-cover"
                  @error="$event.target.src = '/images/placeholder-image.png'"
                />
              </div>
              
              <!-- Video Thumbnail -->
              <div v-else-if="media.type === 'video'" class="aspect-square bg-gray-100 relative">
                <video
                  :src="media.url"
                  class="w-full h-full object-cover"
                  muted
                  preload="metadata"
                >
                </video>
                <div class="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
                  <Icon name="ic:baseline-play-circle" class="text-4xl text-white" />
                </div>
              </div>
              
              <!-- Document Thumbnail -->
              <div v-else class="aspect-square bg-gray-100 flex items-center justify-center">
                <Icon name="ic:baseline-description" class="text-4xl text-gray-400" />
              </div>

              <!-- File Info -->
              <div class="p-2">
                <p class="text-sm font-medium text-gray-800 truncate">
                  {{ media.title || media.originalName }}
                </p>
                <p class="text-xs text-gray-500">
                  {{ formatFileSize(media.fileSize) }} • {{ formatDate(media.createdAt) }}
                </p>
              </div>

              <!-- Actions -->
              <div class="opacity-0 group-hover:opacity-100 transition-opacity absolute top-2 right-2 bg-white rounded-full p-1 shadow">
                <button
                  @click.stop="showMediaActions(media)"
                  class="text-gray-600 hover:text-gray-800"
                >
                  <Icon name="ic:baseline-more-vert" />
                </button>
              </div>
            </div>
          </div>

          <!-- List View -->
          <div v-else class="space-y-2">
            <div
              v-for="media in mediaFiles"
              :key="media.id"
              @click="openMediaViewer(media)"
              @contextmenu.prevent="showMediaContextMenu($event, media)"
              class="flex items-center p-3 border rounded-lg hover:bg-gray-50 cursor-pointer group"
            >
              <!-- Thumbnail -->
              <div class="w-12 h-12 bg-gray-100 rounded mr-3 flex items-center justify-center flex-shrink-0">
                <img
                  v-if="media.type === 'image'"
                  :src="media.thumbnailUrl || media.url"
                  :alt="media.title || media.originalName"
                  class="w-full h-full object-cover rounded"
                  @error="$event.target.src = '/images/placeholder-image.png'"
                />
                <Icon
                  v-else
                  :name="getFileIcon(media.type)"
                  class="text-2xl text-gray-400"
                />
              </div>

              <!-- File Info -->
              <div class="flex-1 min-w-0">
                <p class="font-medium text-gray-800 truncate">
                  {{ media.title || media.originalName }}
                </p>
                <p class="text-sm text-gray-500">
                  {{ formatFileSize(media.fileSize) }} • {{ media.mimeType }} • {{ formatDate(media.createdAt) }}
                </p>
              </div>

              <!-- Actions -->
              <div class="opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  @click.stop="showMediaActions(media)"
                  class="text-gray-500 hover:text-gray-700"
                >
                  <Icon name="ic:baseline-more-vert" />
                </button>
              </div>
            </div>
          </div>
        </div>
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

    <!-- Upload Modal -->
    <MediaUploadModal
      v-if="showUploadModal"
      @close="showUploadModal = false"
      @uploaded="onMediaUploaded"
      :folder-id="currentFolderId"
    />

    <!-- Create Folder Modal -->
    <CreateFolderModal
      v-if="showCreateFolderModal"
      @close="showCreateFolderModal = false"
      @created="onFolderCreated"
      :parent-id="currentFolderId"
    />

    <!-- Media Viewer Modal -->
    <MediaViewerModal
      v-if="showMediaViewer"
      :media="selectedMedia"
      @close="showMediaViewer = false"
      @updated="onMediaUpdated"
      @deleted="onMediaDeleted"
    />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '~/stores/auth'
import { debounce } from 'lodash'

definePageMeta({
  middleware: 'auth'
})

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const loading = ref(false)
const folders = ref([])
const mediaFiles = ref([])
const breadcrumbs = ref([])
const currentFolderId = ref(null)
const viewMode = ref('grid')
const searchQuery = ref('')
const currentPage = ref(1)
const totalPages = ref(1)

const showUploadModal = ref(false)
const showCreateFolderModal = ref(false)
const showMediaViewer = ref(false)
const selectedMedia = ref(null)

const filters = reactive({
  type: ''
})

const fetchMedia = async () => {
  try {
    loading.value = true
    const params = new URLSearchParams({
      page: currentPage.value.toString(),
      limit: '20'
    })

    if (currentFolderId.value) params.append('folderId', currentFolderId.value.toString())
    if (filters.type) params.append('type', filters.type)
    if (searchQuery.value) params.append('search', searchQuery.value)

    const { data } = await $fetch(`/api/media?${params}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${authStore.token}` }
    })

    folders.value = data.folders || []
    mediaFiles.value = data.files || []
    totalPages.value = data.pagination?.totalPages || 1

    // Update breadcrumbs
    if (data.currentFolder) {
      breadcrumbs.value = data.breadcrumbs || []
    } else {
      breadcrumbs.value = []
    }
  } catch (error) {
    console.error('Failed to fetch media:', error)
    useNuxtApp().$toast.error('Failed to load media')
  } finally {
    loading.value = false
  }
}

const navigateToFolder = (folderId) => {
  currentFolderId.value = folderId
  currentPage.value = 1
  fetchMedia()
  
  // Update URL
  if (folderId) {
    router.push({ query: { folder: folderId } })
  } else {
    router.push({ query: {} })
  }
}

const openMediaViewer = (media) => {
  selectedMedia.value = media
  showMediaViewer.value = true
}

const changePage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    fetchMedia()
  }
}

const debouncedSearch = debounce(() => {
  currentPage.value = 1
  fetchMedia()
}, 300)

const onMediaUploaded = (media) => {
  mediaFiles.value.unshift(media)
  showUploadModal.value = false
}

const onFolderCreated = (folder) => {
  folders.value.unshift(folder)
  showCreateFolderModal.value = false
}

const onMediaUpdated = (updatedMedia) => {
  const index = mediaFiles.value.findIndex(m => m.id === updatedMedia.id)
  if (index !== -1) {
    mediaFiles.value[index] = updatedMedia
  }
}

const onMediaDeleted = (mediaId) => {
  mediaFiles.value = mediaFiles.value.filter(m => m.id !== mediaId)
  showMediaViewer.value = false
}

const showMediaActions = (media) => {
  // Show context menu or action modal
  console.log('Show actions for media:', media)
}

const showFolderActions = (folder) => {
  // Show context menu or action modal
  console.log('Show actions for folder:', folder)
}

const showMediaContextMenu = (event, media) => {
  // Show context menu
  console.log('Context menu for media:', media, event)
}

const showFolderContextMenu = (event, folder) => {
  // Show context menu
  console.log('Context menu for folder:', folder, event)
}

const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const formatDate = (date) => {
  return new Date(date).toLocaleDateString()
}

const getFileIcon = (type) => {
  const icons = {
    video: 'ic:baseline-movie',
    document: 'ic:baseline-description',
    audio: 'ic:baseline-audio-file'
  }
  return icons[type] || 'ic:baseline-insert-drive-file'
}

// Watch for query changes
watch(() => route.query.folder, (folderId) => {
  if (folderId !== undefined) {
    currentFolderId.value = folderId ? parseInt(folderId) : null
    fetchMedia()
  }
})

onMounted(() => {
  // Get folder from query params
  if (route.query.folder) {
    currentFolderId.value = parseInt(route.query.folder)
  }
  fetchMedia()
})
</script>