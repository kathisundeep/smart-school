<template>
  <div>
    <PageHeader title="Library" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <input 
            v-model="searchQuery" 
            type="text" 
            placeholder="Search books..." 
            class="input"
          />
          <button @click="advancedSearch" class="btn-secondary">
            Advanced Search
          </button>
        </div>
      </template>
    </PageHeader>

    <!-- Quick Stats -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Books Borrowed</p>
              <p class="text-2xl font-bold">{{ libraryStats.borrowed }}</p>
            </div>
            <Icon name="mdi:book-open" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Due Today</p>
              <p class="text-2xl font-bold text-orange-600">{{ libraryStats.dueToday }}</p>
            </div>
            <Icon name="mdi:clock-alert" class="text-3xl text-orange-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Reserved</p>
              <p class="text-2xl font-bold text-purple-600">{{ libraryStats.reserved }}</p>
            </div>
            <Icon name="mdi:bookmark" class="text-3xl text-purple-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Overdue</p>
              <p class="text-2xl font-bold text-red-600">{{ libraryStats.overdue }}</p>
            </div>
            <Icon name="mdi:alert-circle" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Book Catalog -->
      <div class="lg:col-span-2">
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Browse Books</h3>
            <select v-model="selectedCategory" class="input input-sm">
              <option value="">All Categories</option>
              <option v-for="category in categories" :key="category" :value="category">
                {{ category }}
              </option>
            </select>
          </div>
          <div class="card-body">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div 
                v-for="book in filteredBooks" 
                :key="book.id"
                class="border rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div class="flex space-x-4">
                  <div class="h-20 w-16 bg-gray-200 rounded flex items-center justify-center">
                    <Icon name="mdi:book" class="text-gray-500 text-2xl" />
                  </div>
                  <div class="flex-1">
                    <h4 class="font-semibold">{{ book.title }}</h4>
                    <p class="text-sm text-gray-600">{{ book.author }}</p>
                    <p class="text-xs text-gray-500">{{ book.category }}</p>
                    <div class="mt-2 flex items-center space-x-2">
                      <span :class="book.available ? 'badge badge-green' : 'badge badge-red'">
                        {{ book.available ? 'Available' : 'Borrowed' }}
                      </span>
                    </div>
                  </div>
                </div>
                <div class="mt-3 flex justify-end space-x-2">
                  <button 
                    v-if="book.available"
                    @click="borrowBook(book)"
                    class="btn-primary btn-sm"
                  >
                    Borrow
                  </button>
                  <button 
                    v-else
                    @click="reserveBook(book)"
                    class="btn-secondary btn-sm"
                  >
                    Reserve
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <!-- My Books -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">My Borrowed Books</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="book in borrowedBooks" :key="book.id" class="border-b pb-3 last:border-0">
                <h4 class="font-medium text-sm">{{ book.title }}</h4>
                <p class="text-xs text-gray-600">{{ book.author }}</p>
                <div class="flex justify-between items-center mt-2">
                  <p class="text-xs" :class="book.isOverdue ? 'text-red-600' : 'text-gray-500'">
                    Due: {{ formatDate(book.dueDate) }}
                  </p>
                  <button @click="renewBook(book)" class="text-blue-600 text-xs">
                    Renew
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Reading History -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Reading History</h3>
          </div>
          <div class="card-body">
            <div class="space-y-2">
              <div v-for="book in readingHistory" :key="book.id" class="text-sm">
                <p class="font-medium">{{ book.title }}</p>
                <p class="text-xs text-gray-600">Returned: {{ formatDate(book.returnedDate) }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Recommended Books -->
        <div class="card">
          <div class="card-header">
            <h3 class="text-lg font-semibold">Recommended for You</h3>
          </div>
          <div class="card-body">
            <div class="space-y-3">
              <div v-for="book in recommendedBooks" :key="book.id" class="text-sm">
                <p class="font-medium">{{ book.title }}</p>
                <p class="text-xs text-gray-600">{{ book.author }}</p>
                <button @click="viewBook(book)" class="text-blue-600 text-xs mt-1">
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
import { ref, computed, onMounted } from 'vue'
import { useApi } from '~/composables/useApi'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const { $api } = useApi()
const { showSuccess, showError } = useToast()

const breadcrumbs = [
  { label: 'Student Portal', to: '/student/dashboard' },
  { label: 'Library', to: '/student/library' }
]

const searchQuery = ref('')
const selectedCategory = ref('')
const books = ref([])
const borrowedBooks = ref([])
const readingHistory = ref([])
const recommendedBooks = ref([])

const categories = ['Fiction', 'Science', 'Mathematics', 'History', 'Biography', 'Technology']

const libraryStats = ref({
  borrowed: 3,
  dueToday: 1,
  reserved: 2,
  overdue: 0
})

const filteredBooks = computed(() => {
  return books.value.filter(book => {
    const matchesSearch = !searchQuery.value || 
      book.title.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      book.author.toLowerCase().includes(searchQuery.value.toLowerCase())
    const matchesCategory = !selectedCategory.value || book.category === selectedCategory.value
    return matchesSearch && matchesCategory
  })
})

const borrowBook = (book) => {
  showSuccess(`"${book.title}" has been borrowed successfully`)
}

const reserveBook = (book) => {
  showSuccess(`"${book.title}" has been reserved`)
}

const renewBook = (book) => {
  showSuccess(`"${book.title}" has been renewed`)
}

const viewBook = (book) => {
  console.log('View book:', book)
}

const advancedSearch = () => {
  console.log('Advanced search')
}

onMounted(() => {
  // Mock data
  books.value = [
    { id: 1, title: 'To Kill a Mockingbird', author: 'Harper Lee', category: 'Fiction', available: true },
    { id: 2, title: 'Physics Fundamentals', author: 'Dr. Smith', category: 'Science', available: false },
    { id: 3, title: 'Calculus Made Easy', author: 'Silvanus Thompson', category: 'Mathematics', available: true },
    { id: 4, title: '1984', author: 'George Orwell', category: 'Fiction', available: true }
  ]
  
  borrowedBooks.value = [
    { id: 1, title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', dueDate: '2024-12-30', isOverdue: false },
    { id: 2, title: 'Chemistry Basics', author: 'Dr. Johnson', dueDate: '2024-12-25', isOverdue: true }
  ]
  
  readingHistory.value = [
    { id: 1, title: 'Pride and Prejudice', returnedDate: '2024-12-15' },
    { id: 2, title: 'History of Art', returnedDate: '2024-12-10' }
  ]
  
  recommendedBooks.value = [
    { id: 1, title: 'Brave New World', author: 'Aldous Huxley' },
    { id: 2, title: 'Advanced Physics', author: 'Dr. Brown' }
  ]
})
</script>