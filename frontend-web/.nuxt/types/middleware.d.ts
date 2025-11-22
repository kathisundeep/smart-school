import type { NavigationGuard } from 'vue-router'
export type MiddlewareKey = "auth" | "role-guard"
declare module "/Users/sundeep.kathi/Downloads/smart-school/node_modules/nuxt/dist/pages/runtime/composables" {
  interface PageMeta {
    middleware?: MiddlewareKey | NavigationGuard | Array<MiddlewareKey | NavigationGuard>
  }
}