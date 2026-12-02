import { USE_MOCK } from './config'
import { mockUserService } from './mock/users'
import { apiUserService } from './api/users'
import type { UserService } from './types/user'

export const userService: UserService = USE_MOCK ? mockUserService : apiUserService

export type {
  SystemUser,
  UserPage,
  UserQuery,
  CreateUserPayload,
  UserService,
} from './types/user'
