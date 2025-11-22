<template>
  <div class="mb-6">
    <!-- Breadcrumbs -->
    <nav class="mb-4" v-if="breadcrumbs?.length > 0">
      <ol class="flex items-center space-x-2 text-sm">
        <li v-for="(crumb, index) in breadcrumbs" :key="index" class="flex items-center">
          <NuxtLink 
            v-if="index < breadcrumbs.length - 1"
            :to="crumb.to"
            class="text-gray-500 hover:text-gray-700"
          >
            {{ crumb.label }}
          </NuxtLink>
          <span v-else class="text-gray-900 font-medium">
            {{ crumb.label }}
          </span>
          <Icon 
            v-if="index < breadcrumbs.length - 1" 
            name="mdi:chevron-right" 
            class="mx-2 text-gray-400"
          />
        </li>
      </ol>
    </nav>

    <!-- Header -->
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-gray-900">{{ title }}</h1>
        <p v-if="description" class="mt-1 text-gray-600">{{ description }}</p>
      </div>
      <div v-if="$slots.actions" class="flex items-center space-x-3">
        <slot name="actions" />
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  breadcrumbs: {
    type: Array,
    default: () => []
  }
})
</script>