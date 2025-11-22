<template>
  <div class="min-h-screen bg-secondary-50 dark:bg-secondary-900" v-if="mounted">
    <!-- Header -->
    <div class="bg-white dark:bg-secondary-800 shadow-sm border-b border-secondary-200 dark:border-secondary-700">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div class="flex items-center justify-between">
          <div>
            <h1 class="text-2xl font-bold text-secondary-900 dark:text-white">Settings</h1>
            <p class="mt-1 text-sm text-secondary-600 dark:text-secondary-400">
              Manage your account settings and preferences
            </p>
          </div>
          <Button
            v-if="hasUnsavedChanges"
            @click="saveAllSettings"
            :loading="saving"
            variant="primary"
            class="shadow-lg"
          >
            <Icon name="heroicons:check" class="mr-2 h-4 w-4" />
            Save All Changes
          </Button>
        </div>
      </div>
    </div>

    <!-- Content -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div class="lg:grid lg:grid-cols-12 lg:gap-8">
        <!-- Sidebar Navigation -->
        <div class="lg:col-span-3 mb-8 lg:mb-0">
          <nav class="space-y-1">
            <button
              v-for="(tab, index) in tabs"
              :key="index"
              @click="activeTab = index"
              :class="[
                'w-full group flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200',
                activeTab === index
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-400'
                  : 'text-secondary-600 hover:bg-secondary-100 dark:text-secondary-400 dark:hover:bg-secondary-800'
              ]"
            >
              <Icon
                :name="tab.icon"
                :class="[
                  'mr-3 h-5 w-5 transition-colors',
                  activeTab === index
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-secondary-400 group-hover:text-secondary-500'
                ]"
              />
              {{ tab.name }}
              <Badge v-if="tab.badge" :variant="tab.badgeVariant || 'primary'" size="xs" class="ml-auto">
                {{ tab.badge }}
              </Badge>
            </button>
          </nav>

          <!-- Quick Actions -->
          <div class="mt-8 p-4 bg-primary-50 dark:bg-primary-900/20 rounded-xl">
            <h3 class="text-sm font-medium text-primary-900 dark:text-primary-300 mb-3">Quick Actions</h3>
            <div class="space-y-2">
              <Button variant="ghost" size="sm" class="w-full justify-start" @click="exportData">
                <Icon name="heroicons:arrow-down-tray" class="mr-2 h-4 w-4" />
                Export Data
              </Button>
              <Button variant="ghost" size="sm" class="w-full justify-start text-danger-600 dark:text-danger-400" @click="showDeleteModal = true">
                <Icon name="heroicons:trash" class="mr-2 h-4 w-4" />
                Delete Account
              </Button>
            </div>
          </div>
        </div>

        <!-- Main Content -->
        <div class="lg:col-span-9">
          <div class="bg-white dark:bg-secondary-800 rounded-2xl shadow-soft p-6 animate-slide-up">
            <!-- Profile Settings -->
            <div v-show="activeTab === 0" class="space-y-6">
              <div>
                <h2 class="text-lg font-semibold text-secondary-900 dark:text-white mb-4">Profile Information</h2>
                <p class="text-sm text-secondary-600 dark:text-secondary-400 mb-6">
                  Update your personal details and professional information
                </p>
              </div>

              <!-- Avatar Upload -->
              <div class="flex items-center space-x-6">
                <div class="relative">
                  <img
                    :src="profile.avatar || 'https://ui-avatars.com/api/?name=' + encodeURIComponent((profile.firstName + ' ' + profile.lastName) || 'User')"
                    alt="Avatar"
                    class="h-24 w-24 rounded-full object-cover ring-4 ring-white dark:ring-secondary-700 shadow-soft"
                  />
                  <button
                    @click="$refs.avatarInput.click()"
                    class="absolute bottom-0 right-0 h-8 w-8 rounded-full bg-primary-600 text-white hover:bg-primary-700 transition-colors shadow-lg flex items-center justify-center"
                  >
                    <Icon name="heroicons:camera" class="h-4 w-4" />
                  </button>
                  <input
                    ref="avatarInput"
                    type="file"
                    accept="image/*"
                    class="hidden"
                    @change="onAvatarChange"
                  />
                </div>
                <div>
                  <h3 class="text-sm font-medium text-secondary-900 dark:text-white">Profile Photo</h3>
                  <p class="text-sm text-secondary-500 dark:text-secondary-400">
                    JPG, GIF or PNG. 1MB max.
                  </p>
                </div>
              </div>

              <!-- Form Fields -->
              <div class="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <Input
                  v-model="profile.firstName"
                  label="First Name"
                  placeholder="John"
                  required
                />
                <Input
                  v-model="profile.lastName"
                  label="Last Name"
                  placeholder="Doe"
                  required
                />
                <Input
                  v-model="profile.email"
                  type="email"
                  label="Email Address"
                  placeholder="john@example.com"
                  disabled
                  hint="Contact support to change your email"
                />
                <Input
                  v-model="profile.phone"
                  type="tel"
                  label="Phone Number"
                  placeholder="+1 (555) 000-0000"
                />
                <Select
                  v-model="profile.role"
                  label="Role"
                  :options="roleOptions"
                  disabled
                />
                <Select
                  v-model="profile.department"
                  label="Department"
                  :options="departmentOptions"
                />
              </div>

              <Textarea
                v-model="profile.bio"
                label="Bio"
                placeholder="Tell us about yourself..."
                rows="4"
                maxlength="500"
              />

              <!-- Social Links -->
              <div>
                <h3 class="text-sm font-medium text-secondary-900 dark:text-white mb-4">Social Links</h3>
                <div class="space-y-4">
                  <Input
                    v-model="profile.linkedin"
                    label="LinkedIn"
                    placeholder="https://linkedin.com/in/username"
                    type="url"
                  />
                  <Input
                    v-model="profile.twitter"
                    label="Twitter"
                    placeholder="https://twitter.com/username"
                    type="url"
                  />
                </div>
              </div>
            </div>

            <!-- Account Settings -->
            <div v-show="activeTab === 1" class="space-y-6">
              <div>
                <h2 class="text-lg font-semibold text-secondary-900 dark:text-white mb-4">Account Settings</h2>
                <p class="text-sm text-secondary-600 dark:text-secondary-400 mb-6">
                  Manage your account security and authentication preferences
                </p>
              </div>

              <!-- Change Password -->
              <Card>
                <template #header>
                  <div class="flex items-center justify-between">
                    <h3 class="text-base font-medium text-secondary-900 dark:text-white">Change Password</h3>
                    <Badge variant="info" size="sm">Last changed 30 days ago</Badge>
                  </div>
                </template>
                <div class="space-y-4">
                  <Input
                    v-model="passwordForm.current"
                    type="password"
                    label="Current Password"
                    required
                  />
                  <Input
                    v-model="passwordForm.new"
                    type="password"
                    label="New Password"
                    hint="Must be at least 8 characters"
                    required
                  />
                  <Input
                    v-model="passwordForm.confirm"
                    type="password"
                    label="Confirm New Password"
                    :error="passwordError"
                    required
                  />
                  <Button @click="changePassword" variant="primary">
                    Update Password
                  </Button>
                </div>
              </Card>

              <!-- Two-Factor Authentication -->
              <Card>
                <template #header>
                  <div class="flex items-center justify-between">
                    <h3 class="text-base font-medium text-secondary-900 dark:text-white">Two-Factor Authentication</h3>
                    <Switch v-model="account.twoFactor" />
                  </div>
                </template>
                <p class="text-sm text-secondary-600 dark:text-secondary-400 mb-4">
                  Add an extra layer of security to your account by enabling two-factor authentication
                </p>
                <div v-if="account.twoFactor" class="space-y-4">
                  <div class="p-4 bg-success-50 dark:bg-success-900/20 rounded-lg">
                    <p class="text-sm text-success-800 dark:text-success-300">
                      Two-factor authentication is enabled
                    </p>
                  </div>
                  <Button variant="secondary" size="sm">
                    <Icon name="heroicons:qr-code" class="mr-2 h-4 w-4" />
                    View Recovery Codes
                  </Button>
                </div>
              </Card>

              <!-- Login Sessions -->
              <Card>
                <template #header>
                  <h3 class="text-base font-medium text-secondary-900 dark:text-white">Active Sessions</h3>
                </template>
                <div class="space-y-4">
                  <div v-for="session in sessions" :key="session.id" class="flex items-center justify-between p-4 bg-secondary-50 dark:bg-secondary-900 rounded-lg">
                    <div class="flex items-center space-x-3">
                      <Icon :name="getDeviceIcon(session.device)" class="h-8 w-8 text-secondary-400" />
                      <div>
                        <p class="text-sm font-medium text-secondary-900 dark:text-white">
                          {{ session.device }} · {{ session.browser }}
                        </p>
                        <p class="text-xs text-secondary-500 dark:text-secondary-400">
                          {{ session.location }} · {{ session.lastActive }}
                        </p>
                      </div>
                    </div>
                    <Button v-if="!session.current" variant="ghost" size="sm" @click="revokeSession(session.id)">
                      Revoke
                    </Button>
                    <Badge v-else variant="success" size="sm">Current</Badge>
                  </div>
                </div>
              </Card>
            </div>

            <!-- Notifications -->
            <div v-show="activeTab === 2" class="space-y-6">
              <div>
                <h2 class="text-lg font-semibold text-secondary-900 dark:text-white mb-4">Notification Preferences</h2>
                <p class="text-sm text-secondary-600 dark:text-secondary-400 mb-6">
                  Choose how and when you want to be notified
                </p>
              </div>

              <!-- Email Notifications -->
              <Card>
                <template #header>
                  <h3 class="text-base font-medium text-secondary-900 dark:text-white">Email Notifications</h3>
                </template>
                <div class="space-y-4">
                  <div v-for="notification in emailNotifications" :key="notification.id" class="flex items-center justify-between">
                    <div>
                      <p class="text-sm font-medium text-secondary-900 dark:text-white">{{ notification.title }}</p>
                      <p class="text-xs text-secondary-500 dark:text-secondary-400">{{ notification.description }}</p>
                    </div>
                    <Switch v-model="notification.enabled" />
                  </div>
                </div>
              </Card>

              <!-- Push Notifications -->
              <Card>
                <template #header>
                  <h3 class="text-base font-medium text-secondary-900 dark:text-white">Push Notifications</h3>
                </template>
                <div class="space-y-4">
                  <div v-for="notification in pushNotifications" :key="notification.id" class="flex items-center justify-between">
                    <div>
                      <p class="text-sm font-medium text-secondary-900 dark:text-white">{{ notification.title }}</p>
                      <p class="text-xs text-secondary-500 dark:text-secondary-400">{{ notification.description }}</p>
                    </div>
                    <Switch v-model="notification.enabled" />
                  </div>
                </div>
              </Card>

              <!-- Notification Schedule -->
              <Card>
                <template #header>
                  <h3 class="text-base font-medium text-secondary-900 dark:text-white">Quiet Hours</h3>
                </template>
                <div class="space-y-4">
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-sm font-medium text-secondary-900 dark:text-white">Enable Quiet Hours</p>
                      <p class="text-xs text-secondary-500 dark:text-secondary-400">Mute notifications during specific hours</p>
                    </div>
                    <Switch v-model="notifications.quietHours" />
                  </div>
                  <div v-if="notifications.quietHours" class="grid grid-cols-2 gap-4">
                    <Select
                      v-model="notifications.quietStart"
                      label="Start Time"
                      :options="timeOptions"
                    />
                    <Select
                      v-model="notifications.quietEnd"
                      label="End Time"
                      :options="timeOptions"
                    />
                  </div>
                </div>
              </Card>
            </div>

            <!-- Appearance -->
            <div v-show="activeTab === 3" class="space-y-6">
              <div>
                <h2 class="text-lg font-semibold text-secondary-900 dark:text-white mb-4">Appearance Settings</h2>
                <p class="text-sm text-secondary-600 dark:text-secondary-400 mb-6">
                  Customize how the application looks and feels
                </p>
              </div>

              <!-- Theme Selection -->
              <Card>
                <template #header>
                  <h3 class="text-base font-medium text-secondary-900 dark:text-white">Theme</h3>
                </template>
                <div class="grid grid-cols-3 gap-4">
                  <button
                    v-for="theme in themes"
                    :key="theme.id"
                    @click="appearance.theme = theme.id"
                    :class="[
                      'relative p-4 rounded-xl border-2 transition-all duration-200',
                      appearance.theme === theme.id
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                        : 'border-secondary-200 dark:border-secondary-700 hover:border-secondary-300'
                    ]"
                  >
                    <Icon :name="theme.icon" class="h-8 w-8 mx-auto mb-2" :class="theme.iconClass" />
                    <p class="text-sm font-medium">{{ theme.name }}</p>
                    <div
                      v-if="appearance.theme === theme.id"
                      class="absolute top-2 right-2 h-4 w-4 bg-primary-500 rounded-full flex items-center justify-center"
                    >
                      <Icon name="heroicons:check" class="h-3 w-3 text-white" />
                    </div>
                  </button>
                </div>
              </Card>

              <!-- Color Scheme -->
              <Card>
                <template #header>
                  <h3 class="text-base font-medium text-secondary-900 dark:text-white">Accent Color</h3>
                </template>
                <div class="space-y-4">
                  <div class="grid grid-cols-8 gap-3">
                    <button
                      v-for="color in accentColors"
                      :key="color.id"
                      @click="appearance.accentColor = color.id"
                      :class="[
                        'h-10 w-10 rounded-lg transition-all duration-200 ring-offset-2',
                        appearance.accentColor === color.id
                          ? 'ring-2 ring-offset-2 ring-' + color.id + '-500'
                          : ''
                      ]"
                      :style="{ backgroundColor: color.value }"
                    />
                  </div>
                  <div class="flex items-center space-x-4">
                    <label class="text-sm font-medium text-secondary-900 dark:text-white">Custom Color:</label>
                    <input
                      v-model="appearance.customColor"
                      type="color"
                      class="h-10 w-20 rounded cursor-pointer"
                    />
                  </div>
                </div>
              </Card>

              <!-- Font & Layout -->
              <Card>
                <template #header>
                  <h3 class="text-base font-medium text-secondary-900 dark:text-white">Font & Layout</h3>
                </template>
                <div class="space-y-4">
                  <Select
                    v-model="appearance.font"
                    label="Font Family"
                    :options="fontOptions"
                  />
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-sm font-medium text-secondary-900 dark:text-white">Compact Mode</p>
                      <p class="text-xs text-secondary-500 dark:text-secondary-400">Reduce spacing and padding</p>
                    </div>
                    <Switch v-model="appearance.compactMode" />
                  </div>
                  <div class="flex items-center justify-between">
                    <div>
                      <p class="text-sm font-medium text-secondary-900 dark:text-white">Show Animations</p>
                      <p class="text-xs text-secondary-500 dark:text-secondary-400">Enable UI animations and transitions</p>
                    </div>
                    <Switch v-model="appearance.animations" />
                  </div>
                </div>
              </Card>
            </div>

            <!-- Privacy -->
            <div v-show="activeTab === 4" class="space-y-6">
              <div>
                <h2 class="text-lg font-semibold text-secondary-900 dark:text-white mb-4">Privacy Settings</h2>
                <p class="text-sm text-secondary-600 dark:text-secondary-400 mb-6">
                  Control your privacy and data sharing preferences
                </p>
              </div>

              <!-- Profile Visibility -->
              <Card>
                <template #header>
                  <h3 class="text-base font-medium text-secondary-900 dark:text-white">Profile Visibility</h3>
                </template>
                <div class="space-y-4">
                  <Select
                    v-model="privacy.profileVisibility"
                    label="Who can see your profile?"
                    :options="visibilityOptions"
                  />
                  <div class="space-y-3">
                    <div class="flex items-center justify-between">
                      <label class="text-sm text-secondary-700 dark:text-secondary-300">Show email address</label>
                      <Switch v-model="privacy.showEmail" />
                    </div>
                    <div class="flex items-center justify-between">
                      <label class="text-sm text-secondary-700 dark:text-secondary-300">Show phone number</label>
                      <Switch v-model="privacy.showPhone" />
                    </div>
                    <div class="flex items-center justify-between">
                      <label class="text-sm text-secondary-700 dark:text-secondary-300">Show activity status</label>
                      <Switch v-model="privacy.showActivity" />
                    </div>
                  </div>
                </div>
              </Card>

              <!-- Data Collection -->
              <Card>
                <template #header>
                  <h3 class="text-base font-medium text-secondary-900 dark:text-white">Data Collection</h3>
                </template>
                <div class="space-y-4">
                  <div v-for="item in dataCollection" :key="item.id" class="flex items-start">
                    <Switch v-model="item.enabled" class="mr-3 mt-0.5" />
                    <div>
                      <p class="text-sm font-medium text-secondary-900 dark:text-white">{{ item.title }}</p>
                      <p class="text-xs text-secondary-500 dark:text-secondary-400">{{ item.description }}</p>
                    </div>
                  </div>
                </div>
              </Card>

              <!-- Data Export -->
              <Card>
                <template #header>
                  <h3 class="text-base font-medium text-secondary-900 dark:text-white">Your Data</h3>
                </template>
                <div class="space-y-4">
                  <p class="text-sm text-secondary-600 dark:text-secondary-400">
                    Download a copy of your data or request account deletion
                  </p>
                  <div class="flex space-x-3">
                    <Button variant="secondary" @click="exportUserData">
                      <Icon name="heroicons:arrow-down-tray" class="mr-2 h-4 w-4" />
                      Export My Data
                    </Button>
                    <Button variant="danger" @click="showDeleteModal = true">
                      <Icon name="heroicons:trash" class="mr-2 h-4 w-4" />
                      Delete Account
                    </Button>
                  </div>
                </div>
              </Card>
            </div>

            <!-- Integrations -->
            <div v-show="activeTab === 5" class="space-y-6">
              <div>
                <h2 class="text-lg font-semibold text-secondary-900 dark:text-white mb-4">Third-Party Integrations</h2>
                <p class="text-sm text-secondary-600 dark:text-secondary-400 mb-6">
                  Connect and manage external services
                </p>
              </div>

              <!-- Connected Apps -->
              <Card>
                <template #header>
                  <div class="flex items-center justify-between">
                    <h3 class="text-base font-medium text-secondary-900 dark:text-white">Connected Applications</h3>
                    <Button variant="primary" size="sm" @click="showAddIntegrationModal = true">
                      <Icon name="heroicons:plus" class="mr-2 h-4 w-4" />
                      Add New
                    </Button>
                  </div>
                </template>
                <div class="space-y-4">
                  <div v-for="app in connectedApps" :key="app.id" class="flex items-center justify-between p-4 bg-secondary-50 dark:bg-secondary-900 rounded-lg">
                    <div class="flex items-center space-x-3">
                      <img :src="app.icon" :alt="app.name" class="h-10 w-10 rounded-lg">
                      <div>
                        <p class="text-sm font-medium text-secondary-900 dark:text-white">{{ app.name }}</p>
                        <p class="text-xs text-secondary-500 dark:text-secondary-400">
                          Connected {{ app.connectedAt }}
                        </p>
                      </div>
                    </div>
                    <div class="flex items-center space-x-2">
                      <Badge :variant="app.status === 'active' ? 'success' : 'secondary'" size="sm">
                        {{ app.status }}
                      </Badge>
                      <Button variant="ghost" size="sm" @click="disconnectApp(app.id)">
                        Disconnect
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>

              <!-- API Keys -->
              <Card>
                <template #header>
                  <div class="flex items-center justify-between">
                    <h3 class="text-base font-medium text-secondary-900 dark:text-white">API Keys</h3>
                    <Button variant="secondary" size="sm" @click="generateApiKey">
                      <Icon name="heroicons:key" class="mr-2 h-4 w-4" />
                      Generate New Key
                    </Button>
                  </div>
                </template>
                <div class="space-y-4">
                  <div v-for="key in apiKeys" :key="key.id" class="p-4 bg-secondary-50 dark:bg-secondary-900 rounded-lg">
                    <div class="flex items-start justify-between">
                      <div class="flex-1">
                        <p class="text-sm font-medium text-secondary-900 dark:text-white">{{ key.name }}</p>
                        <p class="text-xs text-secondary-500 dark:text-secondary-400 mt-1">
                          Created {{ key.createdAt }} · Last used {{ key.lastUsed }}
                        </p>
                        <code class="text-xs bg-secondary-200 dark:bg-secondary-700 px-2 py-1 rounded mt-2 inline-block">
                          {{ key.preview }}...
                        </code>
                      </div>
                      <Button variant="ghost" size="sm" @click="revokeApiKey(key.id)">
                        Revoke
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete Account Modal -->
    <Modal
      v-model:show="showDeleteModal"
      title="Delete Account"
      size="md"
    >
      <div class="space-y-4">
        <div class="p-4 bg-danger-50 dark:bg-danger-900/20 rounded-lg">
          <p class="text-sm text-danger-800 dark:text-danger-300">
            <strong>Warning:</strong> This action cannot be undone. All your data will be permanently deleted.
          </p>
        </div>
        <p class="text-sm text-secondary-600 dark:text-secondary-400">
          Please type <strong>DELETE</strong> to confirm:
        </p>
        <Input
          v-model="deleteConfirmation"
          placeholder="Type DELETE to confirm"
        />
      </div>
      <template #footer>
        <Button variant="ghost" @click="showDeleteModal = false">Cancel</Button>
        <Button
          variant="danger"
          @click="deleteAccount"
          :disabled="deleteConfirmation !== 'DELETE'"
        >
          Delete My Account
        </Button>
      </template>
    </Modal>

    <!-- Success Notification -->
    <transition name="toast">
      <div
        v-if="showSuccessToast"
        class="fixed bottom-4 right-4 bg-success-50 dark:bg-success-900/20 text-success-800 dark:text-success-300 px-6 py-4 rounded-lg shadow-lg flex items-center space-x-3 z-50"
      >
        <Icon name="heroicons:check-circle" class="h-6 w-6" />
        <p class="font-medium">Settings saved successfully!</p>
      </div>
    </transition>
  </div>
  <div v-else class="min-h-screen bg-secondary-50 dark:bg-secondary-900 flex items-center justify-center">
    <div class="text-center">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
      <p class="mt-4 text-secondary-600 dark:text-secondary-400">Loading settings...</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useAppStore } from '~/stores/useApp'
import axios from 'axios'

const colorMode = useColorMode()
const app = useAppStore()
const config = useRuntimeConfig()

// State
const mounted = ref(false)
const activeTab = ref(0)
const saving = ref(false)
const showDeleteModal = ref(false)
const showAddIntegrationModal = ref(false)
const showSuccessToast = ref(false)
const deleteConfirmation = ref('')
const passwordError = ref('')

// Tabs configuration
const tabs = [
  { name: 'Profile', icon: 'heroicons:user-circle', badge: null },
  { name: 'Account', icon: 'heroicons:shield-check', badge: null },
  { name: 'Notifications', icon: 'heroicons:bell', badge: '3', badgeVariant: 'warning' },
  { name: 'Appearance', icon: 'heroicons:paint-brush', badge: null },
  { name: 'Privacy', icon: 'heroicons:lock-closed', badge: null },
  { name: 'Integrations', icon: 'heroicons:puzzle-piece', badge: '2', badgeVariant: 'success' }
]

// Profile data
const profile = reactive({
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@smartschool.edu',
  phone: '+1 (555) 123-4567',
  role: 'teacher',
  department: 'mathematics',
  bio: 'Passionate educator with 10+ years of experience in teaching mathematics.',
  avatar: null as string | null,
  linkedin: 'https://linkedin.com/in/johndoe',
  twitter: 'https://twitter.com/johndoe'
})

// Account settings
const account = reactive({
  twoFactor: true
})

const passwordForm = reactive({
  current: '',
  new: '',
  confirm: ''
})

// Sessions
const sessions = ref([
  { id: 1, device: 'MacBook Pro', browser: 'Chrome 118', location: 'New York, US', lastActive: '2 minutes ago', current: true },
  { id: 2, device: 'iPhone 14', browser: 'Safari', location: 'New York, US', lastActive: '1 hour ago', current: false },
  { id: 3, device: 'iPad Air', browser: 'Safari', location: 'Boston, US', lastActive: '3 days ago', current: false }
])

// Notifications
const emailNotifications = reactive([
  { id: 1, title: 'New Messages', description: 'Email me when I receive a new message', enabled: true },
  { id: 2, title: 'Assignment Updates', description: 'Notify me about assignment submissions', enabled: true },
  { id: 3, title: 'System Updates', description: 'Important system and security updates', enabled: false },
  { id: 4, title: 'Weekly Digest', description: 'Summary of weekly activities', enabled: true }
])

const pushNotifications = reactive([
  { id: 1, title: 'Direct Messages', description: 'Push notification for new messages', enabled: true },
  { id: 2, title: 'Mentions', description: 'When someone mentions you', enabled: true },
  { id: 3, title: 'Deadlines', description: 'Upcoming assignment deadlines', enabled: false }
])

const notifications = reactive({
  quietHours: true,
  quietStart: '22:00',
  quietEnd: '08:00'
})

// Appearance
const appearance = reactive({
  theme: colorMode.preference,
  accentColor: 'primary',
  customColor: '#3B82F6',
  font: 'inter',
  compactMode: false,
  animations: true
})

const themes = [
  { id: 'light', name: 'Light', icon: 'heroicons:sun', iconClass: 'text-amber-500' },
  { id: 'dark', name: 'Dark', icon: 'heroicons:moon', iconClass: 'text-indigo-500' },
  { id: 'system', name: 'System', icon: 'heroicons:computer-desktop', iconClass: 'text-secondary-500' }
]

const accentColors = [
  { id: 'primary', value: '#3B82F6' },
  { id: 'purple', value: '#8B5CF6' },
  { id: 'pink', value: '#EC4899' },
  { id: 'red', value: '#EF4444' },
  { id: 'orange', value: '#F97316' },
  { id: 'green', value: '#10B981' },
  { id: 'teal', value: '#14B8A6' },
  { id: 'cyan', value: '#06B6D4' }
]

// Privacy
const privacy = reactive({
  profileVisibility: 'school',
  showEmail: false,
  showPhone: false,
  showActivity: true
})

const dataCollection = reactive([
  { id: 1, title: 'Usage Analytics', description: 'Help improve the app by sharing usage data', enabled: true },
  { id: 2, title: 'Error Reporting', description: 'Automatically report errors to help fix bugs', enabled: true },
  { id: 3, title: 'Marketing Communications', description: 'Receive tips and updates about new features', enabled: false }
])

// Integrations
const connectedApps = ref([
  { id: 1, name: 'Google Calendar', icon: '/icons/google-calendar.png', status: 'active', connectedAt: 'Oct 15, 2023' },
  { id: 2, name: 'Microsoft Teams', icon: '/icons/teams.png', status: 'active', connectedAt: 'Sep 20, 2023' }
])

const apiKeys = ref([
  { id: 1, name: 'Production API Key', preview: 'sk_live_abc123...', createdAt: 'Oct 1, 2023', lastUsed: 'Today' },
  { id: 2, name: 'Development API Key', preview: 'sk_test_xyz789...', createdAt: 'Sep 15, 2023', lastUsed: 'Yesterday' }
])

// Options
const roleOptions = [
  { value: 'admin', label: 'Administrator' },
  { value: 'teacher', label: 'Teacher' },
  { value: 'student', label: 'Student' },
  { value: 'parent', label: 'Parent' }
]

const departmentOptions = [
  { value: 'mathematics', label: 'Mathematics' },
  { value: 'science', label: 'Science' },
  { value: 'english', label: 'English' },
  { value: 'history', label: 'History' },
  { value: 'arts', label: 'Arts' }
]

const fontOptions = [
  { value: 'inter', label: 'Inter' },
  { value: 'jakarta', label: 'Plus Jakarta Sans' },
  { value: 'grotesk', label: 'Space Grotesk' },
  { value: 'system', label: 'System Default' }
]

const visibilityOptions = [
  { value: 'public', label: 'Everyone' },
  { value: 'school', label: 'School Members Only' },
  { value: 'teachers', label: 'Teachers Only' },
  { value: 'private', label: 'Only Me' }
]

const timeOptions = Array.from({ length: 24 }, (_, i) => ({
  value: `${i.toString().padStart(2, '0')}:00`,
  label: `${i.toString().padStart(2, '0')}:00`
}))

// Computed
const hasUnsavedChanges = computed(() => {
  // Add logic to detect changes
  return false
})

// Watchers
watch(() => appearance.theme, (newTheme) => {
  colorMode.preference = newTheme
})

watch(() => passwordForm.confirm, () => {
  if (passwordForm.new && passwordForm.confirm && passwordForm.new !== passwordForm.confirm) {
    passwordError.value = 'Passwords do not match'
  } else {
    passwordError.value = ''
  }
})

// Methods
const saveAllSettings = async () => {
  saving.value = true
  try {
    // Save profile
    await axios.put(`${config.public.apiBase}/users/me`, profile, {
      headers: { Authorization: `Bearer ${app.token}` }
    })
    
    // Save other settings...
    
    showSuccessToast.value = true
    setTimeout(() => {
      showSuccessToast.value = false
    }, 3000)
  } catch (error) {
    console.error('Failed to save settings:', error)
  } finally {
    saving.value = false
  }
}

const onAvatarChange = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = () => {
    profile.avatar = reader.result as string
  }
  reader.readAsDataURL(file)
}

const changePassword = async () => {
  if (passwordError.value) return
  
  try {
    await axios.post(`${config.public.apiBase}/auth/change-password`, passwordForm, {
      headers: { Authorization: `Bearer ${app.token}` }
    })
    
    // Reset form
    Object.assign(passwordForm, { current: '', new: '', confirm: '' })
    
    showSuccessToast.value = true
    setTimeout(() => {
      showSuccessToast.value = false
    }, 3000)
  } catch (error) {
    console.error('Failed to change password:', error)
  }
}

const revokeSession = async (sessionId: number) => {
  try {
    await axios.delete(`${config.public.apiBase}/auth/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${app.token}` }
    })
    
    sessions.value = sessions.value.filter(s => s.id !== sessionId)
  } catch (error) {
    console.error('Failed to revoke session:', error)
  }
}

const exportData = () => {
  console.log('Exporting data...')
}

const exportUserData = async () => {
  try {
    const response = await axios.get(`${config.public.apiBase}/users/me/export`, {
      headers: { Authorization: `Bearer ${app.token}` },
      responseType: 'blob'
    })
    
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', 'user-data.json')
    document.body.appendChild(link)
    link.click()
    link.remove()
  } catch (error) {
    console.error('Failed to export data:', error)
  }
}

const deleteAccount = async () => {
  if (deleteConfirmation.value !== 'DELETE') return
  
  try {
    await axios.delete(`${config.public.apiBase}/users/me`, {
      headers: { Authorization: `Bearer ${app.token}` }
    })
    
    // Logout and redirect
    app.logout()
    await navigateTo('/login')
  } catch (error) {
    console.error('Failed to delete account:', error)
  }
}

const disconnectApp = async (appId: number) => {
  try {
    await axios.delete(`${config.public.apiBase}/integrations/${appId}`, {
      headers: { Authorization: `Bearer ${app.token}` }
    })
    
    connectedApps.value = connectedApps.value.filter(app => app.id !== appId)
  } catch (error) {
    console.error('Failed to disconnect app:', error)
  }
}

const generateApiKey = async () => {
  try {
    const response = await axios.post(`${config.public.apiBase}/api-keys`, {
      name: 'New API Key'
    }, {
      headers: { Authorization: `Bearer ${app.token}` }
    })
    
    apiKeys.value.push(response.data)
  } catch (error) {
    console.error('Failed to generate API key:', error)
  }
}

const revokeApiKey = async (keyId: number) => {
  try {
    await axios.delete(`${config.public.apiBase}/api-keys/${keyId}`, {
      headers: { Authorization: `Bearer ${app.token}` }
    })
    
    apiKeys.value = apiKeys.value.filter(key => key.id !== keyId)
  } catch (error) {
    console.error('Failed to revoke API key:', error)
  }
}

const getDeviceIcon = (device: string) => {
  if (device.includes('iPhone') || device.includes('Android')) return 'heroicons:device-phone-mobile'
  if (device.includes('iPad') || device.includes('Tablet')) return 'heroicons:device-tablet'
  return 'heroicons:computer-desktop'
}

// Load initial data
onMounted(async () => {
  console.log('Settings page mounted')
  try {
    // Small delay to ensure everything is ready
    await new Promise(resolve => setTimeout(resolve, 100))
    mounted.value = true
    // Load user profile, settings, etc.
  } catch (error) {
    console.error('Error mounting settings page:', error)
    mounted.value = true // Show page anyway
  }
})
</script>

<style scoped>
.required::after {
  content: ' *';
  @apply text-danger-500;
}
</style>