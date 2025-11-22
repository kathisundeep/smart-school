<template>
  <div 
    :class="[
      'bg-white dark:bg-secondary-800 rounded-2xl shadow-soft border border-secondary-100 dark:border-secondary-700 overflow-hidden',
      'transition-all duration-300 ease-in-out',
      hover && 'hover:shadow-soft-lg hover:-translate-y-1 cursor-pointer',
      loading && 'animate-pulse-soft',
      className
    ]"
    @click="$emit('click')"
  >
    <!-- Header -->
    <div 
      v-if="$slots.header || title || subtitle"
      :class="[
        'p-6 pb-0',
        headerClass
      ]"
    >
      <slot name="header">
        <div class="flex items-start justify-between">
          <div>
            <h3 
              v-if="title"
              class="text-lg font-semibold text-secondary-900 dark:text-white mb-1"
            >
              {{ title }}
            </h3>
            <p 
              v-if="subtitle"
              class="text-sm text-secondary-600 dark:text-secondary-400"
            >
              {{ subtitle }}
            </p>
          </div>
          <slot name="headerAction" />
        </div>
      </slot>
    </div>

    <!-- Content -->
    <div 
      :class="[
        'p-6',
        !($slots.header || title || subtitle) && 'pt-6',
        contentClass
      ]"
    >
      <slot />
    </div>

    <!-- Footer -->
    <div 
      v-if="$slots.footer"
      :class="[
        'px-6 pb-6',
        footerClass
      ]"
    >
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  title?: string
  subtitle?: string
  hover?: boolean
  loading?: boolean
  className?: string
  headerClass?: string
  contentClass?: string
  footerClass?: string
}

withDefaults(defineProps<Props>(), {
  hover: false,
  loading: false,
  className: '',
  headerClass: '',
  contentClass: '',
  footerClass: ''
})

defineEmits<{
  click: []
}>()
</script>