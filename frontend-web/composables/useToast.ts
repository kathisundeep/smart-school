import { ref } from 'vue'

interface Toast {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message?: string
  duration?: number
}

const toasts = ref<Toast[]>([])

export const useToast = () => {
  const showToast = (toast: Omit<Toast, 'id'>) => {
    const id = Date.now().toString()
    const newToast = {
      id,
      duration: 5000,
      ...toast
    }
    
    toasts.value.push(newToast)
    
    if (newToast.duration > 0) {
      setTimeout(() => {
        removeToast(id)
      }, newToast.duration)
    }
  }
  
  const removeToast = (id: string) => {
    const index = toasts.value.findIndex(t => t.id === id)
    if (index > -1) {
      toasts.value.splice(index, 1)
    }
  }
  
  const showSuccess = (message: string, title = 'Success') => {
    showToast({ type: 'success', title, message })
  }
  
  const showError = (message: string, title = 'Error') => {
    showToast({ type: 'error', title, message })
  }
  
  const showWarning = (message: string, title = 'Warning') => {
    showToast({ type: 'warning', title, message })
  }
  
  const showInfo = (message: string, title = 'Info') => {
    showToast({ type: 'info', title, message })
  }
  
  const confirm = (title: string, message: string): Promise<boolean> => {
    // For now, use browser confirm. In production, use a proper modal
    return Promise.resolve(window.confirm(`${title}\n\n${message}`))
  }
  
  return {
    toasts: toasts as Readonly<typeof toasts>,
    showToast,
    removeToast,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    confirm
  }
}