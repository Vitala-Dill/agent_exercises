# 辰光Agent平台 API 文档

> 版本：1.0.0  
> 基准需求：[PROJECT_PRD_v3.md](../prd/PROJECT_PRD_V3.md)  
> 后端测试报告：[RBAC_BACKEND_TEST_REPORT.md](../test/backend/RBAC_BACKEND_TEST_REPORT.md)  
> 生成方式：由当前后端应用导出的 OpenAPI 3.1 规范 + `src/rbac/constants.py` 权限矩阵整理

---

## 一、概述

| 项 | 值 |
|---|---|
| 服务名称 | 辰光Agent |
| API 版本 | v1 |
| 基础路径 | `http://localhost:8080/api/v1` |
| 协议 | HTTP / JSON |
| 认证方式 | JWT Bearer（`Authorization: Bearer <token>`）|
| 接口总数 | 50 个路径 / 78 个操作 |

### 响应约定

后端统一返回 **HTTP 200**，业务状态放在响应体 `code` 字段：

```json
{ "code": 200, "message": "success", "data": {} }
```

| 业务码 | 含义 |
|---|---|
| 200 | 成功 |
| 400 | 参数错误 / 业务校验失败 |
| 401 | 未登录、token 失效或账号被禁用 |
| 403 | 已登录但无权限，或接口本期停用 |
| 404 | 资源不存在 |

分页接口的 `data` 结构：`{ items, total, page, page_size }`。

### 鉴权与身份

系统固定三种身份：`admin`（管理员）、`operator`（运营人员）、`viewer`（只读用户）。除登录、验证码、`/health` 与 `/users/me` 外，所有接口均通过 `require_permission(code)` 校验权限点；`is_superuser = true` 的引导账号直接放行。业务码 `401`/`403` 的语义见上表。

> 说明：角色与权限写接口本期保留路径但统一返回 `403`，任何身份（含超管）均不可调用。

---

## 二、接口索引

| 分组 | 方法 | 路径 | 摘要 | 鉴权 |
|---|---|---|---|---|
| User | `POST` | `/api/v1/users` | 创建用户 | `user:create` |
| User | `GET` | `/api/v1/users` | List Users | `user:list` |
| User | `GET` | `/api/v1/users/search` | 分页搜索用户 | `user:list` |
| User | `GET` | `/api/v1/users/me` | 获取当前登录用户信息 | 仅需登录 |
| User | `GET` | `/api/v1/users/{user_id}` | Get User | `user:list` |
| User | `DELETE` | `/api/v1/users/{user_id}` | Delete User | `user:delete` |
| User | `PUT` | `/api/v1/users/{user_id}/role` | 设置用户身份 | `user:assign_role` |
| User | `PUT` | `/api/v1/users/{user_id}/roles` | 分配角色（已废弃） | 停用（业务 403） |
| User | `GET` | `/api/v1/users/{user_id}/roles` | Get User Roles List | `user:list` |
| 验证码 | `GET` | `/api/v1/captcha` | 获取验证码 | 匿名可访问 |
| 验证码 | `POST` | `/api/v1/captcha` | 验证验证码 | 匿名可访问 |
| Auth | `POST` | `/api/v1/auth/login` | 用户登录 | 匿名可访问 |
| 权限 | `GET` | `/api/v1/permissions/search` | 分页搜索权限 | `permission:list` |
| 权限 | `GET` | `/api/v1/permissions/{permission_id}` | 获取权限详情 | `permission:list` |
| 权限 | `PUT` | `/api/v1/permissions/{permission_id}` | 更新权限（已停用） | 停用（业务 403） |
| 权限 | `DELETE` | `/api/v1/permissions/{permission_id}` | 删除权限（已停用） | 停用（业务 403） |
| 权限 | `GET` | `/api/v1/permissions/` | 获取所有权限列表 | `permission:list` |
| 权限 | `POST` | `/api/v1/permissions` | 创建权限（已停用） | 停用（业务 403） |
| 角色 | `GET` | `/api/v1/roles/search` | 分页搜索角色 | `role:list` |
| 角色 | `POST` | `/api/v1/roles` | 创建角色（已停用） | 停用（业务 403） |
| 角色 | `GET` | `/api/v1/roles/{role_id}` | Get Role | `role:list` |
| 角色 | `PUT` | `/api/v1/roles/{role_id}` | 更新角色（已停用） | 停用（业务 403） |
| 角色 | `DELETE` | `/api/v1/roles/{role_id}` | 删除角色（已停用） | 停用（业务 403） |
| 角色 | `GET` | `/api/v1/roles/` | Get Roles | `role:list` |
| 角色 | `PUT` | `/api/v1/roles/{role_id}/permissions` | 分配权限（已停用） | 停用（业务 403） |
| 模型供应商 | `POST` | `/api/v1/providers` | 创建供应商 | `provider:create` |
| 模型供应商 | `GET` | `/api/v1/providers` | 供应商列表 | `provider:list` |
| 模型供应商 | `GET` | `/api/v1/providers/{provider_id}` | 供应商详情 | `provider:list` |
| 模型供应商 | `PUT` | `/api/v1/providers/{provider_id}` | 更新供应商 | `provider:update` |
| 模型供应商 | `DELETE` | `/api/v1/providers/{provider_id}` | 删除供应商 | `provider:delete` |
| 模型供应商 | `POST` | `/api/v1/providers/{provider_id}/test` | 测试连接 | `provider:test` |
| 模型管理 | `POST` | `/api/v1/models` | 添加模型 | `model:create` |
| 模型管理 | `GET` | `/api/v1/models` | 模型列表 | `model:list` |
| 模型管理 | `GET` | `/api/v1/models/{model_id}` | 模型详情 | `model:list` |
| 模型管理 | `PUT` | `/api/v1/models/{model_id}` | 更新模型 | `model:update` |
| 模型管理 | `DELETE` | `/api/v1/models/{model_id}` | 删除模型 | `model:delete` |
| Prompt管理 | `POST` | `/api/v1/prompts` | 创建Prompt | `prompt:create` |
| Prompt管理 | `GET` | `/api/v1/prompts` | Prompt列表 | `prompt:list` |
| Prompt管理 | `GET` | `/api/v1/prompts/{prompt_id}` | Prompt详情 | `prompt:list` |
| Prompt管理 | `PUT` | `/api/v1/prompts/{prompt_id}` | 更新Prompt | `prompt:update` |
| Prompt管理 | `DELETE` | `/api/v1/prompts/{prompt_id}` | 删除Prompt | `prompt:delete` |
| Prompt管理 | `POST` | `/api/v1/prompts/{prompt_id}/publish` | 发布新版本 | `prompt:publish` |
| Prompt管理 | `GET` | `/api/v1/prompts/{prompt_id}/versions` | 版本列表 | `prompt:list` |
| Prompt管理 | `POST` | `/api/v1/prompts/{prompt_id}/rollback` | 回滚版本 | `prompt:publish` |
| 知识库管理 | `POST` | `/api/v1/knowledge-bases` | 创建知识库 | `knowledge:create` |
| 知识库管理 | `GET` | `/api/v1/knowledge-bases` | 知识库列表 | `knowledge:list` |
| 知识库管理 | `GET` | `/api/v1/knowledge-bases/{kb_id}` | 知识库详情 | `knowledge:list` |
| 知识库管理 | `PUT` | `/api/v1/knowledge-bases/{kb_id}` | 更新知识库 | `knowledge:update` |
| 知识库管理 | `DELETE` | `/api/v1/knowledge-bases/{kb_id}` | 删除知识库 | `knowledge:delete` |
| 知识库管理 | `PUT` | `/api/v1/knowledge-bases/{kb_id}/config` | 更新分段/检索配置 | `knowledge:update` |
| 知识库管理 | `POST` | `/api/v1/knowledge-bases/{kb_id}/documents` | 上传文档 | `knowledge:upload` |
| 知识库管理 | `GET` | `/api/v1/knowledge-bases/{kb_id}/documents` | 文档列表 | `knowledge:list` |
| 知识库管理 | `DELETE` | `/api/v1/knowledge-bases/{kb_id}/documents/{doc_id}` | 删除文档 | `knowledge:delete` |
| 知识库管理 | `POST` | `/api/v1/knowledge-bases/{kb_id}/documents/{doc_id}/retry` | 重试失败文档 | `knowledge:upload` |
| 知识库管理 | `GET` | `/api/v1/knowledge-bases/{kb_id}/documents/{doc_id}/segments` | 文档分段列表 | `knowledge:list` |
| 知识库管理 | `GET` | `/api/v1/knowledge-bases/{kb_id}/segments` | 分段列表 | `knowledge:list` |
| 知识库管理 | `PUT` | `/api/v1/knowledge-bases/{kb_id}/segments/{seg_id}` | 编辑分段 | `knowledge:update` |
| 知识库管理 | `DELETE` | `/api/v1/knowledge-bases/{kb_id}/segments/{seg_id}` | 删除分段 | `knowledge:delete` |
| 知识库管理 | `POST` | `/api/v1/knowledge-bases/{kb_id}/retrieval-test` | 检索测试 | `knowledge:retrieval_test` |
| 工具管理 | `POST` | `/api/v1/tools` | 注册工具 | `tool:create` |
| 工具管理 | `GET` | `/api/v1/tools` | 工具列表 | `tool:list` |
| 工具管理 | `GET` | `/api/v1/tools/{tool_id}` | 工具详情 | `tool:list` |
| 工具管理 | `PUT` | `/api/v1/tools/{tool_id}` | 更新工具 | `tool:update` |
| 工具管理 | `DELETE` | `/api/v1/tools/{tool_id}` | 删除工具 | `tool:delete` |
| 工具管理 | `POST` | `/api/v1/tools/{tool_id}/enable` | 启用工具 | `tool:update` |
| 工具管理 | `POST` | `/api/v1/tools/{tool_id}/disable` | 禁用工具 | `tool:update` |
| 工具管理 | `POST` | `/api/v1/tools/{tool_id}/test` | 测试工具 | `tool:test` |
| Agent管理 | `POST` | `/api/v1/agents` | 创建Agent | `agent:create` |
| Agent管理 | `GET` | `/api/v1/agents` | Agent列表 | `agent:list` |
| Agent管理 | `GET` | `/api/v1/agents/{agent_id}` | Agent详情 | `agent:list` |
| Agent管理 | `PUT` | `/api/v1/agents/{agent_id}` | 更新Agent | `agent:update` |
| Agent管理 | `DELETE` | `/api/v1/agents/{agent_id}` | 删除Agent | `agent:delete` |
| Agent管理 | `POST` | `/api/v1/agents/{agent_id}/start` | 启动Agent | `agent:operate` |
| Agent管理 | `POST` | `/api/v1/agents/{agent_id}/stop` | 停止Agent | `agent:operate` |
| Agent管理 | `POST` | `/api/v1/agents/{agent_id}/publish` | 发布版本 | `agent:publish` |
| Agent管理 | `GET` | `/api/v1/agents/{agent_id}/versions` | 版本列表 | `agent:list` |
| Agent管理 | `POST` | `/api/v1/agents/{agent_id}/rollback` | 回滚版本 | `agent:publish` |
| 其他 | `GET` | `/health` | Root | 匿名可访问 |

---

## 三、接口详情

### （1）User

### POST `/api/v1/users`
**创建用户**

- **鉴权**：`user:create`
- **分组**：User

**业务约束**

- 必须携带 `role_code`，取值仅允许 `admin` / `operator` / `viewer`；缺失、非法或角色不存在返回 `400`。
- 仅 `user:create`（管理员）可调用；运营人员、只读用户调用返回 `403`。
- 不得通过请求体伪造 `is_superuser`，该字段不可经用户接口授予。

**请求体**（`application/json`）

Schema: `UserCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `username` | string | 是 | — |
| `email` | string (email) | 是 | — |
| `password` | string | 是 | 明文密码，后端以 bcrypt 存储 |
| `role_code` | string | null | 是 | 必填；取值 `admin` / `operator` / `viewer` |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "username": "string",
    "email": "string",
    "is_active": true,
    "is_superuser": false,
    "role_code": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/users`
**List Users**

- **鉴权**：`user:list`
- **分组**：User

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `offset` | query | integer | 否 | — |
| `limit` | query | integer | 否 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 0,
      "username": "string",
      "email": "string",
      "is_active": true,
      "is_superuser": false,
      "role_code": "string"
    }
  ]
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/users/search`
**分页搜索用户**

- **鉴权**：`user:list`
- **分组**：User

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "username": "string",
        "email": "string",
        "is_active": true,
        "is_superuser": false,
        "role_code": "string"
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/users/me`
**获取当前登录用户信息**

- **鉴权**：仅需登录
- **分组**：User

**业务约束**

- 返回当前用户的唯一身份 `role` 与权限编码集合 `permissions`，供前端控制菜单、路由与按钮。
- 仅需登录，不要求权限点。

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "username": "string",
    "email": "string",
    "is_active": true,
    "is_superuser": true,
    "role": "string",
    "permissions": [
      "string"
    ]
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 404 | 用户不存在 |

---

### GET `/api/v1/users/{user_id}`
**Get User**

- **鉴权**：`user:list`
- **分组**：User

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `user_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "username": "string",
    "email": "string",
    "is_active": true,
    "is_superuser": false,
    "roles": [
      {
        "id": 0,
        "code": "string",
        "name": "string",
        "description": "string",
        "permissions": [
          {
            "id": 0,
            "code": "string",
            "name": "string",
            "description": "string"
          }
        ]
      }
    ]
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### DELETE `/api/v1/users/{user_id}`
**Delete User**

- **鉴权**：`user:delete`
- **分组**：User

**业务约束**

- 禁止删除自己；禁止删除引导超管；禁止删除最后一个管理员。
- 删除失败时数据保持不变，返回对应业务错误。

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `user_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/users/{user_id}/role`
**设置用户身份**

- **鉴权**：`user:assign_role`
- **分组**：User

**业务约束**

- 将用户身份收敛为唯一角色；`role_code` 必须合法。
- 禁止修改自己的身份（含管理员修改自己），返回业务错误。
- 禁止将最后一个管理员降级；引导超管账号不可变更身份。

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `user_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `UserRoleUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `role_code` | string | 是 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "username": "string",
    "email": "string",
    "is_active": true,
    "is_superuser": false,
    "roles": [
      {
        "id": 0,
        "code": "string",
        "name": "string",
        "description": "string",
        "permissions": [
          {
            "id": 0,
            "code": "string",
            "name": "string",
            "description": "string"
          }
        ]
      }
    ]
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/users/{user_id}/roles`
**分配角色（已废弃）**

- **鉴权**：停用（业务 403）
- **分组**：User

**业务约束**

- 本期废弃，保留路径以兼容历史调用，统一返回业务 `403`，前端不再调用。

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `user_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 403 | 该接口本期停用 |

---

### GET `/api/v1/users/{user_id}/roles`
**Get User Roles List**

- **鉴权**：`user:list`
- **分组**：User

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `user_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 0,
      "code": "string",
      "name": "string",
      "description": "string",
      "permissions": [
        {
          "id": 0,
          "code": "string",
          "name": "string",
          "description": "string"
        }
      ]
    }
  ]
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### （2）验证码

### GET `/api/v1/captcha`
**获取验证码**

- **鉴权**：匿名可访问
- **分组**：验证码

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "key": "string",
    "image": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 400 | 参数校验失败 |

---

### POST `/api/v1/captcha`
**验证验证码**

- **鉴权**：匿名可访问
- **分组**：验证码

**请求体**（`application/json`）

Schema: `CaptchaVerifyRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `key` | string | 是 | — |
| `code` | string | 是 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": true
}
```

**错误响应**

| code | 场景 |
|---|---|
| 400 | 参数校验失败 |

---

### （3）Auth

### POST `/api/v1/auth/login`
**用户登录**

- **鉴权**：匿名可访问
- **分组**：Auth

**请求体**（`application/json`）

Schema: `LoginRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `username` | string | 是 | — |
| `password` | string | 是 | — |
| `captcha_key` | string | 是 | — |
| `captcha_code` | string | 是 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "access_token": "string",
    "token_type": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 400 | 参数校验失败 |

---

### （4）权限

### GET `/api/v1/permissions/search`
**分页搜索权限**

- **鉴权**：`permission:list`
- **分组**：权限

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "code": "string",
        "name": "string",
        "description": "string"
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/permissions/{permission_id}`
**获取权限详情**

- **鉴权**：`permission:list`
- **分组**：权限

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `permission_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "code": "string",
    "name": "string",
    "description": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/permissions/{permission_id}`
**更新权限（已停用）**

- **鉴权**：停用（业务 403）
- **分组**：权限

**业务约束**

- 本期权限点由初始化脚本维护，写接口停用。

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `permission_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "code": "string",
    "name": "string",
    "description": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 403 | 该接口本期停用 |

---

### DELETE `/api/v1/permissions/{permission_id}`
**删除权限（已停用）**

- **鉴权**：停用（业务 403）
- **分组**：权限

**业务约束**

- 本期权限点由初始化脚本维护，写接口停用。

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `permission_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 403 | 该接口本期停用 |

---

### GET `/api/v1/permissions/`
**获取所有权限列表**

获取所有权限

- **鉴权**：`permission:list`
- **分组**：权限

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 0,
      "code": "string",
      "name": "string",
      "description": "string"
    }
  ]
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/permissions`
**创建权限（已停用）**

- **鉴权**：停用（业务 403）
- **分组**：权限

**业务约束**

- 本期权限点由初始化脚本维护，写接口停用。

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "code": "string",
    "name": "string",
    "description": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 403 | 该接口本期停用 |

---

### （5）角色

### GET `/api/v1/roles/search`
**分页搜索角色**

- **鉴权**：`role:list`
- **分组**：角色

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "code": "string",
        "name": "string",
        "description": "string",
        "permissions": [
          {
            "id": 0,
            "code": "string",
            "name": "string",
            "description": "string"
          }
        ]
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/roles`
**创建角色（已停用）**

- **鉴权**：停用（业务 403）
- **分组**：角色

**业务约束**

- 本期角色固定为三种，写接口停用。

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "code": "string",
    "name": "string",
    "description": "string",
    "permissions": [
      {
        "id": 0,
        "code": "string",
        "name": "string",
        "description": "string"
      }
    ]
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 403 | 该接口本期停用 |

---

### GET `/api/v1/roles/{role_id}`
**Get Role**

- **鉴权**：`role:list`
- **分组**：角色

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `role_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "code": "string",
    "name": "string",
    "description": "string",
    "permissions": [
      {
        "id": 0,
        "code": "string",
        "name": "string",
        "description": "string"
      }
    ]
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/roles/{role_id}`
**更新角色（已停用）**

- **鉴权**：停用（业务 403）
- **分组**：角色

**业务约束**

- 本期角色固定为三种，写接口停用。

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `role_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "code": "string",
    "name": "string",
    "description": "string",
    "permissions": [
      {
        "id": 0,
        "code": "string",
        "name": "string",
        "description": "string"
      }
    ]
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 403 | 该接口本期停用 |

---

### DELETE `/api/v1/roles/{role_id}`
**删除角色（已停用）**

- **鉴权**：停用（业务 403）
- **分组**：角色

**业务约束**

- 本期角色固定为三种，写接口停用。

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `role_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 403 | 该接口本期停用 |

---

### GET `/api/v1/roles/`
**Get Roles**

- **鉴权**：`role:list`
- **分组**：角色

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 0,
      "code": "string",
      "name": "string",
      "description": "string",
      "permissions": [
        {
          "id": 0,
          "code": "string",
          "name": "string",
          "description": "string"
        }
      ]
    }
  ]
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/roles/{role_id}/permissions`
**分配权限（已停用）**

- **鉴权**：停用（业务 403）
- **分组**：角色

**业务约束**

- 本期角色权限由初始化脚本维护，分配权限接口停用。

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `role_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "code": "string",
    "name": "string",
    "description": "string",
    "permissions": [
      {
        "id": 0,
        "code": "string",
        "name": "string",
        "description": "string"
      }
    ]
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 403 | 该接口本期停用 |

---

### （6）模型供应商

### POST `/api/v1/providers`
**创建供应商**

- **鉴权**：`provider:create`
- **分组**：模型供应商

**请求体**（`application/json`）

Schema: `ProviderCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `type` | string | 是 | — |
| `endpoint` | string | 是 | — |
| `api_key` | string | null | 否 | — |
| `description` | string | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "type": "string",
    "status": "string",
    "endpoint": "string",
    "description": "string",
    "model_count": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/providers`
**供应商列表**

- **鉴权**：`provider:list`
- **分组**：模型供应商

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "name": "string",
        "type": "string",
        "status": "string",
        "endpoint": "string",
        "description": "string",
        "model_count": 0
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/providers/{provider_id}`
**供应商详情**

- **鉴权**：`provider:list`
- **分组**：模型供应商

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `provider_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "type": "string",
    "status": "string",
    "endpoint": "string",
    "description": "string",
    "model_count": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/providers/{provider_id}`
**更新供应商**

- **鉴权**：`provider:update`
- **分组**：模型供应商

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `provider_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `ProviderUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `type` | string | null | 否 | — |
| `endpoint` | string | null | 否 | — |
| `api_key` | string | null | 否 | — |
| `description` | string | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "type": "string",
    "status": "string",
    "endpoint": "string",
    "description": "string",
    "model_count": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### DELETE `/api/v1/providers/{provider_id}`
**删除供应商**

- **鉴权**：`provider:delete`
- **分组**：模型供应商

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `provider_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/providers/{provider_id}/test`
**测试连接**

- **鉴权**：`provider:test`
- **分组**：模型供应商

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `provider_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### （7）模型管理

### POST `/api/v1/models`
**添加模型**

- **鉴权**：`model:create`
- **分组**：模型管理

**请求体**（`application/json`）

Schema: `ModelCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `model_id` | string | 是 | — |
| `provider_id` | integer | 是 | — |
| `capabilities` | array<string> | 否 | 默认 `[]` |
| `context_length` | integer | 否 | 默认 `4096` |
| `input_price` | number | 否 | 默认 `0` |
| `output_price` | number | 否 | 默认 `0` |
| `currency` | string | 否 | 默认 `USD` |
| `is_default` | boolean | 否 | 默认 `false` |
| `description` | string | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "model_id": "string",
    "provider_id": 0,
    "provider_name": "string",
    "capabilities": [
      "string"
    ],
    "context_length": 0,
    "status": "string",
    "input_price": 0,
    "output_price": 0,
    "currency": "string",
    "is_default": true,
    "description": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/models`
**模型列表**

- **鉴权**：`model:list`
- **分组**：模型管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `provider_id` | query | integer | null | 否 | 按供应商筛选 |
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "name": "string",
        "model_id": "string",
        "provider_id": 0,
        "provider_name": "string",
        "capabilities": [
          "string"
        ],
        "context_length": 0,
        "status": "string",
        "input_price": 0,
        "output_price": 0,
        "currency": "string",
        "is_default": true,
        "description": "string"
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/models/{model_id}`
**模型详情**

- **鉴权**：`model:list`
- **分组**：模型管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `model_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "model_id": "string",
    "provider_id": 0,
    "provider_name": "string",
    "capabilities": [
      "string"
    ],
    "context_length": 0,
    "status": "string",
    "input_price": 0,
    "output_price": 0,
    "currency": "string",
    "is_default": true,
    "description": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/models/{model_id}`
**更新模型**

- **鉴权**：`model:update`
- **分组**：模型管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `model_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `ModelUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `capabilities` | array<string> | null | 否 | — |
| `context_length` | integer | null | 否 | — |
| `status` | string | null | 否 | — |
| `input_price` | number | null | 否 | — |
| `output_price` | number | null | 否 | — |
| `currency` | string | null | 否 | — |
| `is_default` | boolean | null | 否 | — |
| `description` | string | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "model_id": "string",
    "provider_id": 0,
    "provider_name": "string",
    "capabilities": [
      "string"
    ],
    "context_length": 0,
    "status": "string",
    "input_price": 0,
    "output_price": 0,
    "currency": "string",
    "is_default": true,
    "description": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### DELETE `/api/v1/models/{model_id}`
**删除模型**

- **鉴权**：`model:delete`
- **分组**：模型管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `model_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### （8）Prompt管理

### POST `/api/v1/prompts`
**创建Prompt**

- **鉴权**：`prompt:create`
- **分组**：Prompt管理

**请求体**（`application/json`）

Schema: `PromptCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `description` | string | null | 否 | — |
| `category` | string | 否 | 默认 `general` |
| `tags` | array<string> | 否 | 默认 `[]` |
| `content` | string | 是 | — |
| `variables` | array<PromptVariableSchema> | 否 | 默认 `[]` |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "category": "string",
    "tags": [
      "string"
    ],
    "content": "string",
    "variables": [
      {
        "name": "string",
        "type": "string",
        "description": "string",
        "default_value": "string",
        "required": true
      }
    ],
    "version": "string",
    "status": "string",
    "created_by": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/prompts`
**Prompt列表**

- **鉴权**：`prompt:list`
- **分组**：Prompt管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "name": "string",
        "description": "string",
        "category": "string",
        "tags": [
          "string"
        ],
        "content": "string",
        "variables": [
          {
            "name": "string",
            "type": "string",
            "description": "string",
            "default_value": "string",
            "required": true
          }
        ],
        "version": "string",
        "status": "string",
        "created_by": "string"
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/prompts/{prompt_id}`
**Prompt详情**

- **鉴权**：`prompt:list`
- **分组**：Prompt管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `prompt_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "category": "string",
    "tags": [
      "string"
    ],
    "content": "string",
    "variables": [
      {
        "name": "string",
        "type": "string",
        "description": "string",
        "default_value": "string",
        "required": true
      }
    ],
    "version": "string",
    "status": "string",
    "created_by": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/prompts/{prompt_id}`
**更新Prompt**

- **鉴权**：`prompt:update`
- **分组**：Prompt管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `prompt_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `PromptUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `description` | string | null | 否 | — |
| `category` | string | null | 否 | — |
| `tags` | array<string> | null | 否 | — |
| `content` | string | null | 否 | — |
| `variables` | array<PromptVariableSchema> | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "category": "string",
    "tags": [
      "string"
    ],
    "content": "string",
    "variables": [
      {
        "name": "string",
        "type": "string",
        "description": "string",
        "default_value": "string",
        "required": true
      }
    ],
    "version": "string",
    "status": "string",
    "created_by": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### DELETE `/api/v1/prompts/{prompt_id}`
**删除Prompt**

- **鉴权**：`prompt:delete`
- **分组**：Prompt管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `prompt_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/prompts/{prompt_id}/publish`
**发布新版本**

- **鉴权**：`prompt:publish`
- **分组**：Prompt管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `prompt_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `src__modules__prompt__schema__PublishRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `changelog` | string | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "category": "string",
    "tags": [
      "string"
    ],
    "content": "string",
    "variables": [
      {
        "name": "string",
        "type": "string",
        "description": "string",
        "default_value": "string",
        "required": true
      }
    ],
    "version": "string",
    "status": "string",
    "created_by": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/prompts/{prompt_id}/versions`
**版本列表**

- **鉴权**：`prompt:list`
- **分组**：Prompt管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `prompt_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 0,
      "prompt_id": 0,
      "version": "string",
      "content": "string",
      "changelog": "string",
      "is_current": true,
      "published_by": "string",
      "published_at": "2026-12-02T10:00:00Z"
    }
  ]
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/prompts/{prompt_id}/rollback`
**回滚版本**

- **鉴权**：`prompt:publish`
- **分组**：Prompt管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `prompt_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `src__modules__prompt__schema__RollbackRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `version_id` | integer | 是 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "category": "string",
    "tags": [
      "string"
    ],
    "content": "string",
    "variables": [
      {
        "name": "string",
        "type": "string",
        "description": "string",
        "default_value": "string",
        "required": true
      }
    ],
    "version": "string",
    "status": "string",
    "created_by": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### （9）知识库管理

### POST `/api/v1/knowledge-bases`
**创建知识库**

- **鉴权**：`knowledge:create`
- **分组**：知识库管理

**请求体**（`application/json`）

Schema: `KnowledgeBaseCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `description` | string | null | 否 | — |
| `embedding_model` | string | 否 | 默认 `text-embedding-ada-002` |
| `chunk_method` | string | 否 | 默认 `fixed` |
| `chunk_size` | integer | 否 | 默认 `500` |
| `chunk_overlap` | integer | 否 | 默认 `50` |
| `retrieval_strategy` | string | 否 | 默认 `hybrid` |
| `top_k` | integer | 否 | 默认 `5` |
| `similarity_threshold` | number | 否 | 默认 `0.7` |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "status": "string",
    "document_count": 0,
    "segment_count": 0,
    "embedding_model": "string",
    "chunk_method": "string",
    "chunk_size": 0,
    "chunk_overlap": 0,
    "retrieval_strategy": "string",
    "top_k": 0,
    "similarity_threshold": 0,
    "created_by": "string",
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/knowledge-bases`
**知识库列表**

- **鉴权**：`knowledge:list`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "name": "string",
        "description": "string",
        "status": "string",
        "document_count": 0,
        "segment_count": 0,
        "embedding_model": "string",
        "chunk_method": "string",
        "chunk_size": 0,
        "chunk_overlap": 0,
        "retrieval_strategy": "string",
        "top_k": 0,
        "similarity_threshold": 0,
        "created_by": "string",
        "created_at": "2026-12-02T10:00:00Z",
        "updated_at": "2026-12-02T10:00:00Z"
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/knowledge-bases/{kb_id}`
**知识库详情**

- **鉴权**：`knowledge:list`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "status": "string",
    "document_count": 0,
    "segment_count": 0,
    "embedding_model": "string",
    "chunk_method": "string",
    "chunk_size": 0,
    "chunk_overlap": 0,
    "retrieval_strategy": "string",
    "top_k": 0,
    "similarity_threshold": 0,
    "created_by": "string",
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/knowledge-bases/{kb_id}`
**更新知识库**

- **鉴权**：`knowledge:update`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `KnowledgeBaseUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `description` | string | null | 否 | — |
| `embedding_model` | string | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "status": "string",
    "document_count": 0,
    "segment_count": 0,
    "embedding_model": "string",
    "chunk_method": "string",
    "chunk_size": 0,
    "chunk_overlap": 0,
    "retrieval_strategy": "string",
    "top_k": 0,
    "similarity_threshold": 0,
    "created_by": "string",
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### DELETE `/api/v1/knowledge-bases/{kb_id}`
**删除知识库**

- **鉴权**：`knowledge:delete`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/knowledge-bases/{kb_id}/config`
**更新分段/检索配置**

- **鉴权**：`knowledge:update`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `KnowledgeBaseConfigUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `embedding_model` | string | null | 否 | — |
| `chunk_method` | string | null | 否 | — |
| `chunk_size` | integer | null | 否 | — |
| `chunk_overlap` | integer | null | 否 | — |
| `retrieval_strategy` | string | null | 否 | — |
| `top_k` | integer | null | 否 | — |
| `similarity_threshold` | number | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "status": "string",
    "document_count": 0,
    "segment_count": 0,
    "embedding_model": "string",
    "chunk_method": "string",
    "chunk_size": 0,
    "chunk_overlap": 0,
    "retrieval_strategy": "string",
    "top_k": 0,
    "similarity_threshold": 0,
    "created_by": "string",
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/knowledge-bases/{kb_id}/documents`
**上传文档**

- **鉴权**：`knowledge:upload`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |

**请求体**（`multipart/form-data`）

Schema: `Body_upload_document_api_v1_knowledge_bases__kb_id__documents_post`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `file` | binary (file) | 是 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "knowledge_base_id": 0,
    "file_name": "string",
    "file_type": "string",
    "file_size": "string",
    "minio_path": "string",
    "status": "string",
    "segment_count": 0,
    "word_count": 0,
    "error_message": "string",
    "uploaded_by": "string",
    "uploaded_at": "2026-12-02T10:00:00Z",
    "processed_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/knowledge-bases/{kb_id}/documents`
**文档列表**

- **鉴权**：`knowledge:list`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "knowledge_base_id": 0,
        "file_name": "string",
        "file_type": "string",
        "file_size": "string",
        "minio_path": "string",
        "status": "string",
        "segment_count": 0,
        "word_count": 0,
        "error_message": "string",
        "uploaded_by": "string",
        "uploaded_at": "2026-12-02T10:00:00Z",
        "processed_at": "2026-12-02T10:00:00Z"
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### DELETE `/api/v1/knowledge-bases/{kb_id}/documents/{doc_id}`
**删除文档**

- **鉴权**：`knowledge:delete`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |
| `doc_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/knowledge-bases/{kb_id}/documents/{doc_id}/retry`
**重试失败文档**

- **鉴权**：`knowledge:upload`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |
| `doc_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "knowledge_base_id": 0,
    "file_name": "string",
    "file_type": "string",
    "file_size": "string",
    "minio_path": "string",
    "status": "string",
    "segment_count": 0,
    "word_count": 0,
    "error_message": "string",
    "uploaded_by": "string",
    "uploaded_at": "2026-12-02T10:00:00Z",
    "processed_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/knowledge-bases/{kb_id}/documents/{doc_id}/segments`
**文档分段列表**

- **鉴权**：`knowledge:list`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |
| `doc_id` | path | integer | 是 | — |
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "knowledge_base_id": 0,
        "document_id": 0,
        "position": 0,
        "content": "string",
        "word_count": 0,
        "token_count": 0,
        "hit_count": 0,
        "created_at": "2026-12-02T10:00:00Z",
        "updated_at": "2026-12-02T10:00:00Z"
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/knowledge-bases/{kb_id}/segments`
**分段列表**

- **鉴权**：`knowledge:list`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "knowledge_base_id": 0,
        "document_id": 0,
        "position": 0,
        "content": "string",
        "word_count": 0,
        "token_count": 0,
        "hit_count": 0,
        "created_at": "2026-12-02T10:00:00Z",
        "updated_at": "2026-12-02T10:00:00Z"
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/knowledge-bases/{kb_id}/segments/{seg_id}`
**编辑分段**

- **鉴权**：`knowledge:update`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |
| `seg_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `SegmentUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `content` | string | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "knowledge_base_id": 0,
    "document_id": 0,
    "position": 0,
    "content": "string",
    "word_count": 0,
    "token_count": 0,
    "hit_count": 0,
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### DELETE `/api/v1/knowledge-bases/{kb_id}/segments/{seg_id}`
**删除分段**

- **鉴权**：`knowledge:delete`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |
| `seg_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/knowledge-bases/{kb_id}/retrieval-test`
**检索测试**

- **鉴权**：`knowledge:retrieval_test`
- **分组**：知识库管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `kb_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `RetrievalTestRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `query` | string | 是 | — |
| `strategy` | string | 否 | 默认 `hybrid` |
| `top_k` | integer | 否 | 默认 `5` |
| `similarity_threshold` | number | 否 | 默认 `0.7` |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "segment_id": 0,
      "document_id": 0,
      "document_name": "string",
      "content": "string",
      "score": 0,
      "position": 0
    }
  ]
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### （10）工具管理

### POST `/api/v1/tools`
**注册工具**

- **鉴权**：`tool:create`
- **分组**：工具管理

**请求体**（`application/json`）

Schema: `ToolCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `description` | string | null | 否 | — |
| `type` | string | 是 | — |
| `config` | object | null | 否 | — |
| `function_definition` | FunctionDefinitionSchema | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "config": null,
    "function_definition": null,
    "call_count_7d": 0,
    "success_rate": 0,
    "avg_latency": 0,
    "created_by": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/tools`
**工具列表**

- **鉴权**：`tool:list`
- **分组**：工具管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "name": "string",
        "description": "string",
        "type": "string",
        "status": "string",
        "config": null,
        "function_definition": null,
        "call_count_7d": 0,
        "success_rate": 0,
        "avg_latency": 0,
        "created_by": "string"
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/tools/{tool_id}`
**工具详情**

- **鉴权**：`tool:list`
- **分组**：工具管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `tool_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "config": null,
    "function_definition": null,
    "call_count_7d": 0,
    "success_rate": 0,
    "avg_latency": 0,
    "created_by": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/tools/{tool_id}`
**更新工具**

- **鉴权**：`tool:update`
- **分组**：工具管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `tool_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `ToolUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `description` | string | null | 否 | — |
| `config` | object | null | 否 | — |
| `function_definition` | FunctionDefinitionSchema | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "config": null,
    "function_definition": null,
    "call_count_7d": 0,
    "success_rate": 0,
    "avg_latency": 0,
    "created_by": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### DELETE `/api/v1/tools/{tool_id}`
**删除工具**

- **鉴权**：`tool:delete`
- **分组**：工具管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `tool_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/tools/{tool_id}/enable`
**启用工具**

- **鉴权**：`tool:update`
- **分组**：工具管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `tool_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "config": null,
    "function_definition": null,
    "call_count_7d": 0,
    "success_rate": 0,
    "avg_latency": 0,
    "created_by": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/tools/{tool_id}/disable`
**禁用工具**

- **鉴权**：`tool:update`
- **分组**：工具管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `tool_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "config": null,
    "function_definition": null,
    "call_count_7d": 0,
    "success_rate": 0,
    "avg_latency": 0,
    "created_by": "string"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/tools/{tool_id}/test`
**测试工具**

- **鉴权**：`tool:test`
- **分组**：工具管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `tool_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `ToolTestRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `input` | object | 是 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "success": true,
    "output": null,
    "error": "string",
    "latency_ms": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### （11）Agent管理

### POST `/api/v1/agents`
**创建Agent**

- **鉴权**：`agent:create`
- **分组**：Agent管理

**请求体**（`application/json`）

Schema: `AgentCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `description` | string | null | 否 | — |
| `type` | string | 是 | — |
| `model_id` | integer | null | 否 | — |
| `config` | AgentConfigSchema | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "model_id": 0,
    "config": null,
    "success_rate": 0,
    "call_count_7d": 0,
    "version": "string",
    "created_by": "string",
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/agents`
**Agent列表**

- **鉴权**：`agent:list`
- **分组**：Agent管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `page` | query | integer | 否 | 页码，从1开始 |
| `page_size` | query | integer | 否 | 每页条数 |
| `keyword` | query | string | null | 否 | 搜索关键词 |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "items": [
      {
        "id": 0,
        "name": "string",
        "description": "string",
        "type": "string",
        "status": "string",
        "model_id": 0,
        "config": null,
        "success_rate": 0,
        "call_count_7d": 0,
        "version": "string",
        "created_by": "string",
        "created_at": "2026-12-02T10:00:00Z",
        "updated_at": "2026-12-02T10:00:00Z"
      }
    ],
    "total": 0,
    "page": 0,
    "page_size": 0
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/agents/{agent_id}`
**Agent详情**

- **鉴权**：`agent:list`
- **分组**：Agent管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `agent_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "model_id": 0,
    "config": null,
    "success_rate": 0,
    "call_count_7d": 0,
    "version": "string",
    "created_by": "string",
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### PUT `/api/v1/agents/{agent_id}`
**更新Agent**

- **鉴权**：`agent:update`
- **分组**：Agent管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `agent_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `AgentUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `description` | string | null | 否 | — |
| `type` | string | null | 否 | — |
| `model_id` | integer | null | 否 | — |
| `config` | AgentConfigSchema | null | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "model_id": 0,
    "config": null,
    "success_rate": 0,
    "call_count_7d": 0,
    "version": "string",
    "created_by": "string",
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### DELETE `/api/v1/agents/{agent_id}`
**删除Agent**

- **鉴权**：`agent:delete`
- **分组**：Agent管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `agent_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": null
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/agents/{agent_id}/start`
**启动Agent**

- **鉴权**：`agent:operate`
- **分组**：Agent管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `agent_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "model_id": 0,
    "config": null,
    "success_rate": 0,
    "call_count_7d": 0,
    "version": "string",
    "created_by": "string",
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/agents/{agent_id}/stop`
**停止Agent**

- **鉴权**：`agent:operate`
- **分组**：Agent管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `agent_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "model_id": 0,
    "config": null,
    "success_rate": 0,
    "call_count_7d": 0,
    "version": "string",
    "created_by": "string",
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/agents/{agent_id}/publish`
**发布版本**

- **鉴权**：`agent:publish`
- **分组**：Agent管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `agent_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `src__modules__agent__schema__PublishRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `changelog` | string | 否 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "model_id": 0,
    "config": null,
    "success_rate": 0,
    "call_count_7d": 0,
    "version": "string",
    "created_by": "string",
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### GET `/api/v1/agents/{agent_id}/versions`
**版本列表**

- **鉴权**：`agent:list`
- **分组**：Agent管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `agent_id` | path | integer | 是 | — |

**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": 0,
      "agent_id": 0,
      "version": "string",
      "config": null,
      "changelog": "string",
      "is_current": true,
      "published_by": "string",
      "published_at": "2026-12-02T10:00:00Z"
    }
  ]
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### POST `/api/v1/agents/{agent_id}/rollback`
**回滚版本**

- **鉴权**：`agent:publish`
- **分组**：Agent管理

**路径 / 查询参数**

| 参数 | 位置 | 类型 | 必填 | 说明 |
|---|---|---|---|---|
| `agent_id` | path | integer | 是 | — |

**请求体**（`application/json`）

Schema: `src__modules__agent__schema__RollbackRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `version_id` | integer | 是 | — |


**响应**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": 0,
    "name": "string",
    "description": "string",
    "type": "string",
    "status": "string",
    "model_id": 0,
    "config": null,
    "success_rate": 0,
    "call_count_7d": 0,
    "version": "string",
    "created_by": "string",
    "created_at": "2026-12-02T10:00:00Z",
    "updated_at": "2026-12-02T10:00:00Z"
  }
}
```

**错误响应**

| code | 场景 |
|---|---|
| 401 | 未登录或 token 已过期 / 账号被禁用 |
| 403 | 无权限执行该操作 |
| 404 | 资源不存在 |

---

### （12）其他

### GET `/health`
**Root**

- **鉴权**：匿名可访问

**业务约束**

- 服务存活探针，匿名可访问，不返回统一业务包裹。

**响应**

```json
{
  "status": "ok"
}
```

---

## 附录 A：角色权限矩阵

| 能力域 | admin | operator | viewer |
|---|---|---|---|
| 系统管理查看 | 可查看 | 只读 | 只读 |
| 用户增删改 / 设置身份 | 可操作 | 无 | 无 |
| 角色 / 权限查看 | 可查看 | 只读 | 只读 |
| Agent / Prompt / 知识库 / 工具 / 模型 | 全部 | 读写 | 只读 |
| 供应商管理 | 全部 | 无 | 无 |

---

## 附录 B：数据模型（Schemas）

### `AgentCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `description` | string | null | 否 | — |
| `type` | string | 是 | — |
| `model_id` | integer | null | 否 | — |
| `config` | AgentConfigSchema | null | 否 | — |

### `AgentUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `description` | string | null | 否 | — |
| `type` | string | null | 否 | — |
| `model_id` | integer | null | 否 | — |
| `config` | AgentConfigSchema | null | 否 | — |

### `Body_upload_document_api_v1_knowledge_bases__kb_id__documents_post`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `file` | binary (file) | 是 | — |

### `CaptchaVerifyRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `key` | string | 是 | — |
| `code` | string | 是 | — |

### `KnowledgeBaseConfigUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `embedding_model` | string | null | 否 | — |
| `chunk_method` | string | null | 否 | — |
| `chunk_size` | integer | null | 否 | — |
| `chunk_overlap` | integer | null | 否 | — |
| `retrieval_strategy` | string | null | 否 | — |
| `top_k` | integer | null | 否 | — |
| `similarity_threshold` | number | null | 否 | — |

### `KnowledgeBaseCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `description` | string | null | 否 | — |
| `embedding_model` | string | 否 | 默认 `text-embedding-ada-002` |
| `chunk_method` | string | 否 | 默认 `fixed` |
| `chunk_size` | integer | 否 | 默认 `500` |
| `chunk_overlap` | integer | 否 | 默认 `50` |
| `retrieval_strategy` | string | 否 | 默认 `hybrid` |
| `top_k` | integer | 否 | 默认 `5` |
| `similarity_threshold` | number | 否 | 默认 `0.7` |

### `KnowledgeBaseUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `description` | string | null | 否 | — |
| `embedding_model` | string | null | 否 | — |

### `LoginRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `username` | string | 是 | — |
| `password` | string | 是 | — |
| `captcha_key` | string | 是 | — |
| `captcha_code` | string | 是 | — |

### `ModelCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `model_id` | string | 是 | — |
| `provider_id` | integer | 是 | — |
| `capabilities` | array<string> | 否 | 默认 `[]` |
| `context_length` | integer | 否 | 默认 `4096` |
| `input_price` | number | 否 | 默认 `0` |
| `output_price` | number | 否 | 默认 `0` |
| `currency` | string | 否 | 默认 `USD` |
| `is_default` | boolean | 否 | 默认 `false` |
| `description` | string | null | 否 | — |

### `ModelUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `capabilities` | array<string> | null | 否 | — |
| `context_length` | integer | null | 否 | — |
| `status` | string | null | 否 | — |
| `input_price` | number | null | 否 | — |
| `output_price` | number | null | 否 | — |
| `currency` | string | null | 否 | — |
| `is_default` | boolean | null | 否 | — |
| `description` | string | null | 否 | — |

### `PromptCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `description` | string | null | 否 | — |
| `category` | string | 否 | 默认 `general` |
| `tags` | array<string> | 否 | 默认 `[]` |
| `content` | string | 是 | — |
| `variables` | array<PromptVariableSchema> | 否 | 默认 `[]` |

### `PromptUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `description` | string | null | 否 | — |
| `category` | string | null | 否 | — |
| `tags` | array<string> | null | 否 | — |
| `content` | string | null | 否 | — |
| `variables` | array<PromptVariableSchema> | null | 否 | — |

### `ProviderCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `type` | string | 是 | — |
| `endpoint` | string | 是 | — |
| `api_key` | string | null | 否 | — |
| `description` | string | null | 否 | — |

### `ProviderUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `type` | string | null | 否 | — |
| `endpoint` | string | null | 否 | — |
| `api_key` | string | null | 否 | — |
| `description` | string | null | 否 | — |

### `RetrievalTestRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `query` | string | 是 | — |
| `strategy` | string | 否 | 默认 `hybrid` |
| `top_k` | integer | 否 | 默认 `5` |
| `similarity_threshold` | number | 否 | 默认 `0.7` |

### `SegmentUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `content` | string | null | 否 | — |

### `ToolCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `description` | string | null | 否 | — |
| `type` | string | 是 | — |
| `config` | object | null | 否 | — |
| `function_definition` | FunctionDefinitionSchema | null | 否 | — |

### `ToolTestRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `input` | object | 是 | — |

### `ToolUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | null | 否 | — |
| `description` | string | null | 否 | — |
| `config` | object | null | 否 | — |
| `function_definition` | FunctionDefinitionSchema | null | 否 | — |

### `UserCreate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `username` | string | 是 | — |
| `email` | string (email) | 是 | — |
| `password` | string | 是 | 明文密码，后端以 bcrypt 存储 |
| `role_code` | string | null | 是 | 必填；取值 `admin` / `operator` / `viewer` |

### `UserRoleUpdate`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `role_code` | string | 是 | — |

### `src__modules__agent__schema__PublishRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `changelog` | string | 否 | — |

### `src__modules__agent__schema__RollbackRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `version_id` | integer | 是 | — |

### `src__modules__prompt__schema__PublishRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `changelog` | string | 否 | — |

### `src__modules__prompt__schema__RollbackRequest`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `version_id` | integer | 是 | — |

### `AgentConfigSchema`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `model` | object | null | 否 | — |
| `prompt` | object | null | 否 | — |
| `rag` | object | null | 否 | — |
| `tools` | object | null | 否 | — |
| `advanced` | object | null | 否 | — |

### `FunctionDefinitionSchema`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `description` | string | 是 | — |
| `parameters` | object | 是 | — |

### `PromptVariableSchema`

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | — |
| `type` | string | 否 | 默认 `string` |
| `description` | string | 否 | — |
| `default_value` | string | null | 否 | — |
| `required` | boolean | 否 | 默认 `true` |

---

## 附录 C：变更记录

| 版本 | 日期 | 说明 |
|---|---|---|
| 1.0.0 | 2026-12-02 | 基于 RBAC 改造后的当前后端代码导出，覆盖 50 条路径 / 78 个操作与权限点映射 |
| 1.0.1 | 2026-12-03 | 前后端联调校正：用户响应补充 `is_superuser`；删除用户成功返回 `data: true` |
