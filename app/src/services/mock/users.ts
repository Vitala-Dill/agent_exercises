import { hasPermission, isRoleCode, type RoleCode } from '@/lib/rbac'
import { MOCK_SESSION_KEY } from './auth'
import {
  allocateMockUserId,
  findMockUserById,
  getMockUserRecords,
  toCurrentUser,
  type MockUserRecord,
} from './data/rbac-users'
import type {
  CreateUserPayload,
  SystemUser,
  UserPage,
  UserQuery,
  UserService,
} from '../types/user'

export class MockBizError extends Error {
  code: number
  constructor(code: number, message: string) {
    super(message)
    this.name = 'MockBizError'
    this.code = code
  }
}

function currentRecord(): MockUserRecord | null {
  const rawId = localStorage.getItem(MOCK_SESSION_KEY)
  return rawId ? (findMockUserById(Number(rawId)) ?? null) : null
}

export function assertMockPermission(code: string): MockUserRecord {
  const record = currentRecord()
  if (!record) throw new MockBizError(401, '未登录或 token 已过期')
  if (!hasPermission(toCurrentUser(record), code)) {
    throw new MockBizError(403, '无权限执行该操作')
  }
  return record
}

function isAdminRecord(record: MockUserRecord): boolean {
  return record.role === 'admin' || record.is_superuser
}

function adminCount(): number {
  return getMockUserRecords().filter(isAdminRecord).length
}

function isLastAdmin(record: MockUserRecord): boolean {
  return isAdminRecord(record) && adminCount() <= 1
}

function toSystemUser(record: MockUserRecord): SystemUser {
  return {
    id: record.id,
    username: record.username,
    email: record.email,
    is_active: record.is_active,
    is_superuser: record.is_superuser,
    role: record.role,
  }
}

export const mockUserService: UserService = {
  async getUsers(query?: UserQuery): Promise<UserPage> {
    assertMockPermission('user:list')
    const keyword = query?.keyword?.trim().toLowerCase()
    let items = [...getMockUserRecords()].sort((a, b) => a.id - b.id)
    if (keyword) {
      items = items.filter(
        (user) =>
          user.username.toLowerCase().includes(keyword) ||
          user.email.toLowerCase().includes(keyword),
      )
    }
    const page = Math.max(1, query?.page ?? 1)
    const pageSize = Math.max(1, query?.page_size ?? 10)
    const start = (page - 1) * pageSize
    return {
      items: items.slice(start, start + pageSize).map(toSystemUser),
      total: items.length,
      page,
      page_size: pageSize,
    }
  },

  async getUser(id: number): Promise<SystemUser> {
    assertMockPermission('user:list')
    const record = findMockUserById(id)
    if (!record) throw new MockBizError(404, '用户不存在')
    return toSystemUser(record)
  },

  async createUser(payload: CreateUserPayload): Promise<SystemUser> {
    assertMockPermission('user:create')
    const username = payload.username?.trim()
    const email = payload.email?.trim()
    if (!username || !email || !payload.password) {
      throw new MockBizError(400, '请填写所有字段')
    }
    if (!payload.role_code || !isRoleCode(payload.role_code)) {
      throw new MockBizError(400, '必须指定合法身份')
    }
    if (getMockUserRecords().some((user) => user.username === username)) {
      throw new MockBizError(400, '用户名已存在')
    }
    const record: MockUserRecord = {
      id: allocateMockUserId(),
      username,
      email,
      password: payload.password,
      is_active: true,
      is_superuser: false,
      role: payload.role_code,
    }
    getMockUserRecords().push(record)
    return toSystemUser(record)
  },

  async setUserRole(id: number, roleCode: RoleCode): Promise<SystemUser> {
    assertMockPermission('user:assign_role')
    const actor = currentRecord()
    const record = findMockUserById(id)
    if (!record) throw new MockBizError(404, '用户不存在')
    if (!isRoleCode(roleCode)) throw new MockBizError(400, '身份不合法')
    if (actor && actor.id === record.id) {
      throw new MockBizError(400, '不能修改自己的身份')
    }
    if (record.is_superuser) {
      throw new MockBizError(400, '引导超管账号不可降级')
    }
    if (isLastAdmin(record) && roleCode !== 'admin') {
      throw new MockBizError(400, '系统必须至少保留一个管理员')
    }
    record.role = roleCode
    return toSystemUser(record)
  },

  async deleteUser(id: number): Promise<void> {
    assertMockPermission('user:delete')
    const actor = currentRecord()
    const record = findMockUserById(id)
    if (!record) throw new MockBizError(404, '用户不存在')
    if (actor && actor.id === record.id) {
      throw new MockBizError(400, '不能删除自己')
    }
    if (record.is_superuser) {
      throw new MockBizError(400, '引导超管账号不可删除')
    }
    if (isLastAdmin(record)) {
      throw new MockBizError(400, '系统必须至少保留一个管理员')
    }
    const records = getMockUserRecords()
    const index = records.findIndex((user) => user.id === id)
    if (index >= 0) records.splice(index, 1)
  },
}
