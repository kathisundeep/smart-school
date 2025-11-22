<template>
  <div class="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-100 dark:from-secondary-900 dark:to-secondary-800 flex items-center justify-center px-4">
    <div class="max-w-md w-full">
      <!-- Logo and Title -->
      <div class="text-center mb-8">
        <div class="inline-flex items-center justify-center h-20 w-20 bg-white dark:bg-secondary-800 rounded-2xl shadow-soft mb-4">
          <Icon name="heroicons:academic-cap" class="h-12 w-12 text-primary-600" />
        </div>
        <h1 class="text-3xl font-bold text-secondary-900 dark:text-white">Smart School</h1>
        <p class="mt-2 text-secondary-600 dark:text-secondary-400">Choose your login portal</p>
      </div>

      <!-- Login Portal Selection -->
      <div class="bg-white dark:bg-secondary-800 rounded-2xl shadow-soft p-8">
        <div class="grid grid-cols-2 gap-4">
          <button
            v-for="portal in loginPortals"
            :key="portal.role"
            @click="selectPortal(portal)"
            class="group relative p-6 rounded-xl border-2 border-secondary-200 dark:border-secondary-700 hover:border-primary-500 dark:hover:border-primary-400 transition-all duration-300 hover:shadow-soft"
          >
            <div class="flex flex-col items-center space-y-3">
              <div :class="[
                'h-12 w-12 rounded-full flex items-center justify-center transition-colors',
                portal.bgClass
              ]">
                <Icon :name="portal.icon" class="h-6 w-6" :class="portal.iconClass" />
              </div>
              <span class="text-sm font-medium text-secondary-900 dark:text-white">
                {{ portal.name }}
              </span>
            </div>
          </button>
        </div>

        <div class="mt-6 text-center">
          <p class="text-sm text-secondary-600 dark:text-secondary-400">
            Need help? 
            <NuxtLink to="/support" class="text-primary-600 hover:text-primary-700 font-medium">
              Contact Support
            </NuxtLink>
          </p>
        </div>
      </div>

      <!-- Super Admin Login Link -->
      <div class="mt-8 text-center">
        <NuxtLink 
          to="/super-admin/login" 
          class="text-xs text-secondary-500 hover:text-secondary-600 dark:text-secondary-400 dark:hover:text-secondary-300"
        >
          Super Admin Access →
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
interface LoginPortal {
  role: string;
  name: string;
  icon: string;
  bgClass: string;
  iconClass: string;
  description: string;
}

const loginPortals: LoginPortal[] = [
  {
    role: 'student',
    name: 'Student',
    icon: 'heroicons:user-circle',
    bgClass: 'bg-blue-100 dark:bg-blue-900/20 group-hover:bg-blue-200 dark:group-hover:bg-blue-900/30',
    iconClass: 'text-blue-600 dark:text-blue-400',
    description: 'Access your classes, assignments, and grades'
  },
  {
    role: 'teacher',
    name: 'Teacher',
    icon: 'heroicons:academic-cap',
    bgClass: 'bg-green-100 dark:bg-green-900/20 group-hover:bg-green-200 dark:group-hover:bg-green-900/30',
    iconClass: 'text-green-600 dark:text-green-400',
    description: 'Manage your classes and students'
  },
  {
    role: 'parent',
    name: 'Parent',
    icon: 'heroicons:user-group',
    bgClass: 'bg-purple-100 dark:bg-purple-900/20 group-hover:bg-purple-200 dark:group-hover:bg-purple-900/30',
    iconClass: 'text-purple-600 dark:text-purple-400',
    description: "Monitor your child's progress"
  },
  {
    role: 'management',
    name: 'Management',
    icon: 'heroicons:building-office',
    bgClass: 'bg-orange-100 dark:bg-orange-900/20 group-hover:bg-orange-200 dark:group-hover:bg-orange-900/30',
    iconClass: 'text-orange-600 dark:text-orange-400',
    description: 'School administration and oversight'
  },
  {
    role: 'staff',
    name: 'Staff',
    icon: 'heroicons:identification',
    bgClass: 'bg-cyan-100 dark:bg-cyan-900/20 group-hover:bg-cyan-200 dark:group-hover:bg-cyan-900/30',
    iconClass: 'text-cyan-600 dark:text-cyan-400',
    description: 'Non-teaching staff portal'
  },
  {
    role: 'vendor',
    name: 'Vendor',
    icon: 'heroicons:truck',
    bgClass: 'bg-pink-100 dark:bg-pink-900/20 group-hover:bg-pink-200 dark:group-hover:bg-pink-900/30',
    iconClass: 'text-pink-600 dark:text-pink-400',
    description: 'Supplier and service provider access'
  }
];

const selectPortal = (portal: LoginPortal) => {
  navigateTo(`/login/${portal.role}`);
};
</script>