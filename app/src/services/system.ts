// API 密钥 / 审计日志 / 告警 / 系统配置本期后端未提供接口，页面沿用演示数据。
// 用户、角色、权限页面分别通过 userService / rbacService 对接真实后端。
import { mockSystemService } from './mock/system'

export const systemService = mockSystemService

// 导出真实后端类型，供后续接入系统辅助模块时使用
export type {
  BackendUser,
  BackendUserWithRoles,
  BackendRole,
  BackendPermission,
  PageResult,
} from './api/system'
