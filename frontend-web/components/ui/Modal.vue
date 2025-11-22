<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="show"
        class="fixed inset-0 z-50 overflow-y-auto"
        @click="handleBackdropClick"
      >
        <!-- Backdrop -->
        <div class="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm" />
        
        <!-- Modal Container -->
        <div class="flex min-h-screen items-center justify-center p-4">
          <Transition
            enter-active-class="transition duration-300 ease-out"
            enter-from-class="opacity-0 scale-95 translate-y-4"
            enter-to-class="opacity-100 scale-100 translate-y-0"
            leave-active-class="transition duration-200 ease-in"
            leave-from-class="opacity-100 scale-100 translate-y-0"
            leave-to-class="opacity-0 scale-95 translate-y-4"
          >
            <div
              v-if="show"
              :class="modalClasses"
              @click.stop
            >
              <!-- Header -->
              <div
                v-if="$slots.header || title || closable"
                class="flex items-center justify-between p-6 pb-0"
              >
                <slot name="header">
                  <h3
                    v-if="title"
                    class="text-lg font-semibold text-secondary-900 dark:text-white"
                  >
                    {{ title }}
                  </h3>
                </slot>
                
                <button
                  v-if="closable"
                  class="text-secondary-400 hover:text-secondary-600 dark:text-secondary-500 dark:hover:text-secondary-400 transition-colors"
                  @click="handleClose"
                >
                  <XMarkIcon class="h-6 w-6" />
                </button>
              </div>

              <!-- Content -->
              <div :class="contentClasses">
                <slot />
              </div>

              <!-- Footer -->
              <div
                v-if="$slots.footer"
                class="flex items-center justify-end gap-3 p-6 pt-0 border-t border-secondary-100 dark:border-secondary-700"
              >
                <slot name="footer" />
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, watch, nextTick } from 'vue'
import { XMarkIcon } from '@heroicons/vue/24/outline'

interface Props {
  show: boolean
  title?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'full'
  closable?: boolean
  closeOnBackdrop?: boolean
  scrollable?: boolean
  className?: string
}

const props = withDefaults(defineProps<Props>(), {
  size: 'md',
  closable: true,
  closeOnBackdrop: true,
  scrollable: false,
  className: ''
})

const emit = defineEmits<{
  'update:show': [value: boolean]
  close: []
  open: []
}>()

const modalClasses = computed(() => {
  const baseClasses = [
    'relative bg-white dark:bg-secondary-800 rounded-2xl shadow-2xl',
    'transform transition-all duration-300',
    'max-h-[90vh]',
    props.className
  ]

  // Size classes
  const sizeClasses = {
    xs: 'w-full max-w-xs',
    sm: 'w-full max-w-sm',
    md: 'w-full max-w-md',
    lg: 'w-full max-w-lg',
    xl: 'w-full max-w-xl',
    full: 'w-full max-w-6xl mx-4'
  }

  // Scrollable classes
  const scrollClasses = props.scrollable ? 'overflow-hidden flex flex-col' : ''

  return [
    ...baseClasses,
    sizeClasses[props.size],
    scrollClasses
  ]
})

const contentClasses = computed(() => {
  const baseClasses = ['p-6']
  
  if (!props.$slots.header && !props.title) {
    baseClasses.push('pt-6')
  }
  
  if (props.scrollable) {
    baseClasses.push('flex-1 overflow-y-auto')
  }

  return baseClasses
})

const handleClose = () => {
  emit('update:show', false)
  emit('close')
}

const handleBackdropClick = () => {
  if (props.closeOnBackdrop) {
    handleClose()
  }
}

// Handle body scroll lock
watch(
  () => props.show,
  (newVal) => {
    nextTick(() => {
      if (newVal) {
        document.body.style.overflow = 'hidden'
        emit('open')
      } else {
        document.body.style.overflow = ''
      }
    })
  }
)

// Cleanup on unmount
onBeforeUnmount(() => {
  document.body.style.overflow = ''
})
</script>