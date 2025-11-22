<template>
  <div>
    <PageHeader title="My Tasks" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <select v-model="filterStatus" class="input">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          <button @click="showCreateModal = true" class="btn-primary">
            <Icon name="mdi:plus" class="mr-2" />
            Add Task
          </button>
        </div>
      </template>
    </PageHeader>

    <!-- Summary Cards -->
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Total Tasks</p>
              <p class="text-2xl font-bold">{{ taskStats.total }}</p>
            </div>
            <Icon name="mdi:clipboard-list" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Pending</p>
              <p class="text-2xl font-bold text-yellow-600">{{ taskStats.pending }}</p>
            </div>
            <Icon name="mdi:clock-outline" class="text-3xl text-yellow-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">In Progress</p>
              <p class="text-2xl font-bold text-blue-600">{{ taskStats.inProgress }}</p>
            </div>
            <Icon name="mdi:progress-check" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Completed</p>
              <p class="text-2xl font-bold text-green-600">{{ taskStats.completed }}</p>
            </div>
            <Icon name="mdi:check-circle" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>
    </div>

    <!-- Task List -->
    <div class="card">
      <div class="card-header">
        <h3 class="text-lg font-semibold">Task List</h3>
      </div>
      <div class="card-body">
        <div class="space-y-4">
          <div 
            v-for="task in filteredTasks" 
            :key="task.id"
            class="border rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div class="flex justify-between items-start mb-3">
              <div class="flex items-start space-x-3">
                <div 
                  class="h-10 w-10 rounded-full flex items-center justify-center"
                  :class="getTaskPriorityColor(task.priority)"
                >
                  <Icon :name="getTaskIcon(task.type)" class="text-white" />
                </div>
                <div>
                  <h4 class="font-semibold">{{ task.title }}</h4>
                  <p class="text-sm text-gray-600">{{ task.description }}</p>
                  <div class="flex items-center space-x-3 mt-2 text-sm text-gray-500">
                    <span>Due: {{ formatDate(task.dueDate) }}</span>
                    <span>Priority: {{ task.priority }}</span>
                    <span v-if="task.category">Category: {{ task.category }}</span>
                  </div>
                </div>
              </div>
              <div class="flex items-center space-x-2">
                <span :class="getTaskStatusClass(task.status)">
                  {{ task.status }}
                </span>
                <div class="relative">
                  <button @click="toggleTaskMenu(task.id)" class="btn-icon">
                    <Icon name="mdi:dots-vertical" />
                  </button>
                </div>
              </div>
            </div>
            
            <div v-if="task.progress" class="mb-3">
              <div class="flex justify-between text-sm mb-1">
                <span>Progress</span>
                <span>{{ task.progress }}%</span>
              </div>
              <div class="w-full bg-gray-200 rounded-full h-2">
                <div 
                  class="h-2 rounded-full transition-all"
                  :class="task.progress === 100 ? 'bg-green-500' : 'bg-blue-500'"
                  :style="{ width: `${task.progress}%` }"
                ></div>
              </div>
            </div>

            <div class="flex justify-between items-center">
              <div class="flex space-x-2">
                <button 
                  v-if="task.status !== 'completed'"
                  @click="updateTaskStatus(task, 'in-progress')"
                  class="btn-secondary btn-sm"
                >
                  Start
                </button>
                <button 
                  v-if="task.status === 'in-progress'"
                  @click="updateTaskStatus(task, 'completed')"
                  class="btn-primary btn-sm"
                >
                  Complete
                </button>
                <button @click="editTask(task)" class="btn-secondary btn-sm">
                  Edit
                </button>
              </div>
              <p class="text-xs text-gray-500">
                Created: {{ formatDate(task.createdDate) }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Task Modal -->
    <Modal v-model="showCreateModal" title="Create New Task" size="lg">
      <div class="space-y-4">
        <div>
          <label class="label required">Title</label>
          <input v-model="taskForm.title" type="text" class="input" required />
        </div>
        
        <div>
          <label class="label">Description</label>
          <textarea v-model="taskForm.description" rows="3" class="input"></textarea>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="label">Priority</label>
            <select v-model="taskForm.priority" class="input">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          
          <div>
            <label class="label">Category</label>
            <select v-model="taskForm.category" class="input">
              <option value="teaching">Teaching</option>
              <option value="grading">Grading</option>
              <option value="admin">Administrative</option>
              <option value="meeting">Meeting</option>
            </select>
          </div>
        </div>

        <div>
          <label class="label">Due Date</label>
          <input v-model="taskForm.dueDate" type="date" class="input" />
        </div>
      </div>

      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showCreateModal = false" class="btn-secondary">Cancel</button>
        <button @click="createTask" class="btn-primary">Create Task</button>
      </div>
    </Modal>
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
  { label: 'Staff Portal', to: '/staff/dashboard' },
  { label: 'My Tasks', to: '/staff/tasks' }
]

const tasks = ref([])
const filterStatus = ref('')
const showCreateModal = ref(false)
const taskForm = ref({
  title: '',
  description: '',
  priority: 'medium',
  category: 'teaching',
  dueDate: ''
})

const taskStats = ref({
  total: 15,
  pending: 5,
  inProgress: 3,
  completed: 7
})

const filteredTasks = computed(() => {
  if (!filterStatus.value) return tasks.value
  return tasks.value.filter(task => task.status === filterStatus.value)
})

const getTaskPriorityColor = (priority) => {
  const colors = {
    high: 'bg-red-500',
    medium: 'bg-yellow-500',
    low: 'bg-green-500'
  }
  return colors[priority] || 'bg-gray-500'
}

const getTaskIcon = (type) => {
  const icons = {
    teaching: 'mdi:school',
    grading: 'mdi:clipboard-text',
    admin: 'mdi:cog',
    meeting: 'mdi:account-group'
  }
  return icons[type] || 'mdi:clipboard-check'
}

const getTaskStatusClass = (status) => {
  const classes = {
    pending: 'badge badge-yellow',
    'in-progress': 'badge badge-blue',
    completed: 'badge badge-green'
  }
  return classes[status] || 'badge badge-gray'
}

const toggleTaskMenu = (taskId) => {
  console.log('Toggle menu for task:', taskId)
}

const updateTaskStatus = (task, newStatus) => {
  task.status = newStatus
  if (newStatus === 'completed') {
    task.progress = 100
  }
  showSuccess(`Task marked as ${newStatus}`)
}

const editTask = (task) => {
  console.log('Edit task:', task)
}

const createTask = () => {
  tasks.value.push({
    id: Date.now(),
    ...taskForm.value,
    status: 'pending',
    progress: 0,
    createdDate: new Date().toISOString().split('T')[0]
  })
  
  showSuccess('Task created successfully')
  showCreateModal.value = false
  taskForm.value = {
    title: '',
    description: '',
    priority: 'medium',
    category: 'teaching',
    dueDate: ''
  }
}

onMounted(() => {
  // Mock data
  tasks.value = [
    {
      id: 1,
      title: 'Grade Mathematics Test Papers',
      description: 'Grade Class 10 mathematics test papers',
      type: 'grading',
      priority: 'high',
      status: 'pending',
      category: 'grading',
      dueDate: '2024-12-25',
      createdDate: '2024-12-20',
      progress: 0
    },
    {
      id: 2,
      title: 'Prepare Lesson Plan',
      description: 'Create lesson plan for next week algebra topics',
      type: 'teaching',
      priority: 'medium',
      status: 'in-progress',
      category: 'teaching',
      dueDate: '2024-12-24',
      createdDate: '2024-12-19',
      progress: 60
    },
    {
      id: 3,
      title: 'Staff Meeting Preparation',
      description: 'Prepare monthly progress report for staff meeting',
      type: 'meeting',
      priority: 'medium',
      status: 'completed',
      category: 'meeting',
      dueDate: '2024-12-23',
      createdDate: '2024-12-18',
      progress: 100
    }
  ]
})
</script>