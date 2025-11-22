import { ComputedRef, Ref } from 'vue'
export type LayoutKey = "auth" | "default" | "super-admin-dashboard" | "super-admin"
declare module "/Users/sundeep.kathi/Downloads/smart-school/node_modules/nuxt/dist/pages/runtime/composables" {
  interface PageMeta {
    layout?: false | LayoutKey | Ref<LayoutKey> | ComputedRef<LayoutKey>
  }
}