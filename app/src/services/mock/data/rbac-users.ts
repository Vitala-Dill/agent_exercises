import type { CurrentUser } from '@/services/types/auth'
import { PERMISSION_CODES, permissionsForRole, type RoleCode } from '@/lib/rbac'

export interface MockUserRecord {
  id: number
  username: string
  email: string
  password: string
  is_active: boolean
  is_superuser: boolean
  role: RoleCode | null
}

const INITIAL_USERS: readonly MockUserRecord[] = Object.freeze([
  { id: 1, username: 'admin', email: 'admin@example.com', password: '123456', is_active: true, is_superuser: true, role: 'admin' },
  { id: 2, username: 'operator', email: 'operator@example.com', password: '123456', is_active: true, is_superuser: false, role: 'operator' },
  { id: 3, username: 'viewer', email: 'viewer@example.com', password: '123456', is_active: true, is_superuser: false, role: 'viewer' },
  { id: 4, username: 'zhangsan', email: 'zhangsan@example.com', password: '123456', is_active: true, is_superuser: false, role: 'operator' },
  { id: 5, username: 'lisi', email: 'lisi@example.com', password: '123456', is_active: true, is_superuser: false, role: 'viewer' },
  { id: 6, username: 'zhaoliu', email: 'zhaoliu@example.com', password: '123456', is_active: false, is_superuser: false, role: 'viewer' },
])

let records: MockUserRecord[] = INITIAL_USERS.map((user) => ({ ...user }))
let nextId = 100

export function getMockUserRecords(): MockUserRecord[] {
  return records
}

export function resetMockUserRecords(): void {
  records = INITIAL_USERS.map((user) => ({ ...user }))
  nextId = 100
}

export function allocateMockUserId(): number {
  nextId += 1
  return nextId
}

export function findMockUserByUsername(username: string): MockUserRecord | undefined {
  return records.find((user) => user.username === username)
}

export function findMockUserById(id: number): MockUserRecord | undefined {
  return records.find((user) => user.id === id)
}

export function toCurrentUser(user: MockUserRecord): CurrentUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    is_active: user.is_active,
    is_superuser: user.is_superuser,
    role: user.role,
    permissions: user.is_superuser
      ? [...PERMISSION_CODES]
      : [...permissionsForRole(user.role)],
  }
}
