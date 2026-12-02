import { USE_MOCK } from './config'
import { mockRbacService } from './mock/rbac'
import { apiRbacService } from './api/rbac'
import type { RbacService } from './types/rbac'

export const rbacService: RbacService = USE_MOCK ? mockRbacService : apiRbacService

export type {
  RbacRole,
  RbacPermission,
  RbacPage,
  RbacQuery,
  RbacService,
} from './types/rbac'
