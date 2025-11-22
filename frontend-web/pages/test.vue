<template>
  <div class="p-6 max-w-6xl mx-auto space-y-6">
    <h1 class="text-3xl font-bold text-secondary-900 dark:text-white mb-8">UI Component Test Page</h1>
    
    <!-- Cards -->
    <section>
      <h2 class="text-2xl font-semibold mb-4">Cards</h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card
          title="Basic Card"
          subtitle="This is a subtitle"
          class="card-hover"
        >
          <p class="text-secondary-600 dark:text-secondary-400">
            This is a basic card with a title and subtitle. It has hover effects and dark mode support.
          </p>
        </Card>
        
        <Card loading class="card-hover">
          <p class="text-secondary-600 dark:text-secondary-400">
            This card is in a loading state.
          </p>
        </Card>
        
        <Card hover class="cursor-pointer">
          <template #header>
            <div class="flex items-center justify-between">
              <h3 class="text-lg font-semibold">Custom Header</h3>
              <Button size="sm" variant="ghost">
                <Icon name="heroicons:ellipsis-horizontal" class="h-4 w-4" />
              </Button>
            </div>
          </template>
          <p class="text-secondary-600 dark:text-secondary-400">
            Card with custom header and actions.
          </p>
        </Card>
      </div>
    </section>

    <!-- Buttons -->
    <section>
      <h2 class="text-2xl font-semibold mb-4">Buttons</h2>
      <div class="flex flex-wrap gap-4">
        <Button variant="primary">Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="success">Success</Button>
        <Button variant="warning">Warning</Button>
        <Button variant="danger">Danger</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="outline">Outline</Button>
      </div>
      
      <div class="flex flex-wrap gap-4 mt-4">
        <Button size="xs">Extra Small</Button>
        <Button size="sm">Small</Button>
        <Button size="md">Medium</Button>
        <Button size="lg">Large</Button>
        <Button size="xl">Extra Large</Button>
      </div>
      
      <div class="flex flex-wrap gap-4 mt-4">
        <Button loading>Loading...</Button>
        <Button disabled>Disabled</Button>
        <Button rounded>Rounded</Button>
      </div>
    </section>

    <!-- Badges -->
    <section>
      <h2 class="text-2xl font-semibold mb-4">Badges</h2>
      <div class="flex flex-wrap gap-4">
        <Badge variant="primary">Primary</Badge>
        <Badge variant="secondary">Secondary</Badge>
        <Badge variant="success">Success</Badge>
        <Badge variant="warning">Warning</Badge>
        <Badge variant="danger">Danger</Badge>
        <Badge variant="info">Info</Badge>
      </div>
      
      <div class="flex flex-wrap gap-4 mt-4">
        <Badge size="xs" variant="primary">Extra Small</Badge>
        <Badge size="sm" variant="primary">Small</Badge>
        <Badge size="md" variant="primary">Medium</Badge>
        <Badge size="lg" variant="primary">Large</Badge>
      </div>
      
      <div class="flex flex-wrap gap-4 mt-4">
        <Badge rounded variant="success">Rounded</Badge>
        <Badge closable variant="warning" @close="handleClose">Closable</Badge>
      </div>
    </section>

    <!-- Form Inputs -->
    <section>
      <h2 class="text-2xl font-semibold mb-4">Form Inputs</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Input
          v-model="form.email"
          type="email"
          label="Email Address"
          placeholder="Enter your email"
          hint="We'll never share your email"
        />
        
        <Input
          v-model="form.password"
          type="password"
          label="Password"
          placeholder="Enter your password"
          required
        />
        
        <Input
          v-model="form.search"
          type="search"
          label="Search"
          placeholder="Search for something..."
          clearable
        />
        
        <Input
          v-model="form.error"
          label="With Error"
          placeholder="This has an error"
          error="This field is required"
        />
      </div>
    </section>

    <!-- Modal -->
    <section>
      <h2 class="text-2xl font-semibold mb-4">Modal</h2>
      <div class="flex gap-4">
        <Button @click="showModal = true">Open Modal</Button>
        <Button variant="secondary" @click="showLargeModal = true">Open Large Modal</Button>
      </div>
      
      <Modal
        v-model:show="showModal"
        title="Example Modal"
        size="md"
      >
        <p class="text-secondary-600 dark:text-secondary-400">
          This is a modal dialog. It supports different sizes and can be closed by clicking outside or pressing the close button.
        </p>
        <template #footer>
          <Button variant="ghost" @click="showModal = false">Cancel</Button>
          <Button variant="primary" @click="showModal = false">Save Changes</Button>
        </template>
      </Modal>
      
      <Modal
        v-model:show="showLargeModal"
        title="Large Modal Example"
        size="lg"
      >
        <div class="space-y-4">
          <p class="text-secondary-600 dark:text-secondary-400">
            This is a larger modal with more content. Perfect for forms or detailed information.
          </p>
          <Input
            v-model="form.modalInput"
            label="Example Input"
            placeholder="Type something..."
          />
        </div>
        <template #footer>
          <Button variant="ghost" @click="showLargeModal = false">Close</Button>
        </template>
      </Modal>
    </section>

    <!-- Charts -->
    <section>
      <h2 class="text-2xl font-semibold mb-4">Charts</h2>
      <Card>
        <div class="h-64">
          <LineChart
            :labels="chartData.labels"
            :datasets="chartData.datasets"
            title="Sample Line Chart"
          />
        </div>
      </Card>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'

const showModal = ref(false)
const showLargeModal = ref(false)

const form = reactive({
  email: '',
  password: '',
  search: '',
  error: '',
  modalInput: ''
})

const chartData = reactive({
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
  datasets: [
    {
      label: 'Revenue',
      data: [30, 45, 60, 55, 70, 85],
      borderColor: '#3B82F6',
      backgroundColor: '#3B82F620'
    },
    {
      label: 'Expenses',
      data: [20, 35, 40, 30, 45, 50],
      borderColor: '#EF4444',
      backgroundColor: '#EF444420'
    }
  ]
})

const handleClose = () => {
  console.log('Badge closed')
}
</script>