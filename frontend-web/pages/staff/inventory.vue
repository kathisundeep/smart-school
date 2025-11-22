<template>
  <div>
    <PageHeader title="Inventory Management" :breadcrumbs="breadcrumbs">
      <template #actions>
        <div class="flex space-x-3">
          <button @click="showAddItemModal = true" class="btn-primary">
            <Icon name="mdi:plus" class="mr-2" />
            Add Item
          </button>
          <button @click="generateReport" class="btn-secondary">
            <Icon name="mdi:file-chart" class="mr-2" />
            Generate Report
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
              <p class="text-sm text-gray-600">Total Items</p>
              <p class="text-2xl font-bold">{{ inventoryStats.totalItems }}</p>
            </div>
            <Icon name="mdi:package-variant" class="text-3xl text-blue-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Low Stock</p>
              <p class="text-2xl font-bold text-red-600">{{ inventoryStats.lowStock }}</p>
            </div>
            <Icon name="mdi:alert-circle" class="text-3xl text-red-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Out of Stock</p>
              <p class="text-2xl font-bold text-orange-600">{{ inventoryStats.outOfStock }}</p>
            </div>
            <Icon name="mdi:package-variant-remove" class="text-3xl text-orange-500" />
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm text-gray-600">Total Value</p>
              <p class="text-2xl font-bold">₹{{ formatCurrency(inventoryStats.totalValue) }}</p>
            </div>
            <Icon name="mdi:currency-inr" class="text-3xl text-green-500" />
          </div>
        </div>
      </div>
    </div>

    <!-- Inventory List -->
    <div class="card">
      <div class="card-header">
        <h3 class="text-lg font-semibold">Inventory Items</h3>
        <div class="flex space-x-3">
          <select v-model="filterCategory" class="input input-sm">
            <option value="">All Categories</option>
            <option v-for="category in categories" :key="category" :value="category">
              {{ category }}
            </option>
          </select>
          <input v-model="searchQuery" type="text" placeholder="Search items..." class="input input-sm" />
        </div>
      </div>
      <div class="card-body">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Category</th>
                <th>Stock Quantity</th>
                <th>Unit Price</th>
                <th>Total Value</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in filteredItems" :key="item.id">
                <td>
                  <div class="flex items-center space-x-3">
                    <div class="h-10 w-10 bg-gray-200 rounded flex items-center justify-center">
                      <Icon :name="getCategoryIcon(item.category)" class="text-gray-600" />
                    </div>
                    <div>
                      <p class="font-medium">{{ item.name }}</p>
                      <p class="text-sm text-gray-600">{{ item.code }}</p>
                    </div>
                  </div>
                </td>
                <td>{{ item.category }}</td>
                <td>
                  <div class="flex items-center space-x-2">
                    <span>{{ item.quantity }}</span>
                    <span class="text-sm text-gray-500">{{ item.unit }}</span>
                  </div>
                </td>
                <td>₹{{ formatCurrency(item.unitPrice) }}</td>
                <td>₹{{ formatCurrency(item.quantity * item.unitPrice) }}</td>
                <td>
                  <span :class="getStockStatusClass(item)">{{ getStockStatus(item) }}</span>
                </td>
                <td>
                  <div class="flex space-x-1">
                    <button @click="updateStock(item)" class="btn-secondary btn-sm">
                      <Icon name="mdi:package-variant-plus" />
                    </button>
                    <button @click="editItem(item)" class="btn-secondary btn-sm">
                      <Icon name="mdi:pencil" />
                    </button>
                    <button @click="deleteItem(item)" class="btn-secondary btn-sm text-red-600">
                      <Icon name="mdi:delete" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Recent Transactions -->
    <div class="card mt-6">
      <div class="card-header">
        <h3 class="text-lg font-semibold">Recent Transactions</h3>
      </div>
      <div class="card-body">
        <div class="space-y-3">
          <div v-for="transaction in recentTransactions" :key="transaction.id" class="flex items-center justify-between p-3 border rounded-lg">
            <div class="flex items-center space-x-3">
              <div 
                class="h-8 w-8 rounded-full flex items-center justify-center"
                :class="transaction.type === 'in' ? 'bg-green-100' : 'bg-red-100'"
              >
                <Icon 
                  :name="transaction.type === 'in' ? 'mdi:arrow-down' : 'mdi:arrow-up'"
                  :class="transaction.type === 'in' ? 'text-green-600' : 'text-red-600'"
                />
              </div>
              <div>
                <p class="font-medium">{{ transaction.itemName }}</p>
                <p class="text-sm text-gray-600">{{ transaction.description }}</p>
              </div>
            </div>
            <div class="text-right">
              <p class="font-medium">{{ transaction.quantity }} {{ transaction.unit }}</p>
              <p class="text-sm text-gray-500">{{ formatDate(transaction.date) }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Item Modal -->
    <Modal v-model="showAddItemModal" title="Add New Item" size="lg">
      <div class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="label required">Item Name</label>
            <input v-model="itemForm.name" type="text" class="input" required />
          </div>
          <div>
            <label class="label required">Item Code</label>
            <input v-model="itemForm.code" type="text" class="input" required />
          </div>
        </div>
        
        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="label required">Category</label>
            <select v-model="itemForm.category" class="input" required>
              <option value="">Select Category</option>
              <option v-for="category in categories" :key="category" :value="category">
                {{ category }}
              </option>
            </select>
          </div>
          <div>
            <label class="label required">Unit</label>
            <select v-model="itemForm.unit" class="input" required>
              <option value="pcs">Pieces</option>
              <option value="kg">Kilograms</option>
              <option value="ltr">Liters</option>
              <option value="box">Boxes</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-4">
          <div>
            <label class="label required">Quantity</label>
            <input v-model.number="itemForm.quantity" type="number" class="input" required />
          </div>
          <div>
            <label class="label required">Unit Price</label>
            <input v-model.number="itemForm.unitPrice" type="number" step="0.01" class="input" required />
          </div>
          <div>
            <label class="label required">Minimum Stock</label>
            <input v-model.number="itemForm.minStock" type="number" class="input" required />
          </div>
        </div>

        <div>
          <label class="label">Description</label>
          <textarea v-model="itemForm.description" rows="3" class="input"></textarea>
        </div>
      </div>

      <div class="mt-6 flex justify-end space-x-3">
        <button @click="showAddItemModal = false" class="btn-secondary">Cancel</button>
        <button @click="addItem" class="btn-primary">Add Item</button>
      </div>
    </Modal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useToast } from '~/composables/useToast'
import { formatDate } from '~/utils/date'

const { showSuccess } = useToast()

const breadcrumbs = [
  { label: 'Staff Portal', to: '/staff/dashboard' },
  { label: 'Inventory Management', to: '/staff/inventory' }
]

const items = ref([])
const recentTransactions = ref([])
const categories = ['Stationery', 'Electronics', 'Furniture', 'Sports', 'Medical', 'Cleaning']
const filterCategory = ref('')
const searchQuery = ref('')
const showAddItemModal = ref(false)

const inventoryStats = ref({
  totalItems: 150,
  lowStock: 8,
  outOfStock: 3,
  totalValue: 125000
})

const itemForm = ref({
  name: '',
  code: '',
  category: '',
  unit: 'pcs',
  quantity: 0,
  unitPrice: 0,
  minStock: 0,
  description: ''
})

const filteredItems = computed(() => {
  return items.value.filter(item => {
    const matchesCategory = !filterCategory.value || item.category === filterCategory.value
    const matchesSearch = !searchQuery.value || 
      item.name.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
      item.code.toLowerCase().includes(searchQuery.value.toLowerCase())
    return matchesCategory && matchesSearch
  })
})

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN').format(amount || 0)
}

const getCategoryIcon = (category) => {
  const icons = {
    'Stationery': 'mdi:pen',
    'Electronics': 'mdi:laptop',
    'Furniture': 'mdi:chair-rolling',
    'Sports': 'mdi:soccer',
    'Medical': 'mdi:medical-bag',
    'Cleaning': 'mdi:spray'
  }
  return icons[category] || 'mdi:package-variant'
}

const getStockStatus = (item) => {
  if (item.quantity === 0) return 'Out of Stock'
  if (item.quantity <= item.minStock) return 'Low Stock'
  return 'In Stock'
}

const getStockStatusClass = (item) => {
  const status = getStockStatus(item)
  const classes = {
    'Out of Stock': 'badge badge-red',
    'Low Stock': 'badge badge-yellow',
    'In Stock': 'badge badge-green'
  }
  return classes[status]
}

const updateStock = (item) => {
  console.log('Update stock for:', item)
}

const editItem = (item) => {
  console.log('Edit item:', item)
}

const deleteItem = (item) => {
  const index = items.value.findIndex(i => i.id === item.id)
  if (index > -1) {
    items.value.splice(index, 1)
    showSuccess(`${item.name} deleted successfully`)
  }
}

const addItem = () => {
  items.value.push({
    id: Date.now(),
    ...itemForm.value
  })
  
  showSuccess('Item added successfully')
  showAddItemModal.value = false
  itemForm.value = {
    name: '',
    code: '',
    category: '',
    unit: 'pcs',
    quantity: 0,
    unitPrice: 0,
    minStock: 0,
    description: ''
  }
}

const generateReport = () => {
  showSuccess('Generating inventory report...')
}

onMounted(() => {
  items.value = [
    {
      id: 1,
      name: 'Whiteboard Markers',
      code: 'STN-001',
      category: 'Stationery',
      quantity: 25,
      unit: 'pcs',
      unitPrice: 50,
      minStock: 10
    },
    {
      id: 2,
      name: 'Laptop',
      code: 'ELC-001',
      category: 'Electronics',
      quantity: 5,
      unit: 'pcs',
      unitPrice: 45000,
      minStock: 2
    },
    {
      id: 3,
      name: 'Student Chairs',
      code: 'FUR-001',
      category: 'Furniture',
      quantity: 0,
      unit: 'pcs',
      unitPrice: 2500,
      minStock: 5
    }
  ]
  
  recentTransactions.value = [
    {
      id: 1,
      itemName: 'Whiteboard Markers',
      description: 'Stock replenishment',
      type: 'in',
      quantity: 50,
      unit: 'pcs',
      date: '2024-12-22'
    },
    {
      id: 2,
      itemName: 'Student Chairs',
      description: 'Classroom setup',
      type: 'out',
      quantity: 20,
      unit: 'pcs',
      date: '2024-12-21'
    }
  ]
})
</script>