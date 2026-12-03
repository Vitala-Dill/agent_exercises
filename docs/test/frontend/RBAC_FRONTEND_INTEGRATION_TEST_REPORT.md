# RBAC 前端联调测试报告

> 项目：辰光Agent平台（前端 `app/` + 后端 `src/`）
> 日期：2026-12-03
> 测试对象：RBAC 三级身份（`admin` / `operator` / `viewer`）与业务模块前后端联调
> 需求依据：[PRD v3](../../prd/PROJECT_PRD_v3.md) 第六~十三章；[API 文档](../../api/chenguang-agent-platform-api.md)
> 测试类型：真实后端联调（HTTP + 前端服务层 + 组件渲染）+ 后端契约测试 + 前端单元测试
> 前版报告：RBAC 前端 Mock 测试报告（已被本报告取代）

---

## 一、测试结论

| 指标 | 结果 |
|---|---|
| 后端测试 | **88 通过 / 2 失败**（失败为既有环境问题，见 §7.3） |
| 前端契约测试（后端 pytest） | **11 通过 / 0 失败** |
| 前端单元测试 | **23 通过 / 0 失败**（3 个文件） |
| 前端实时联调测试 | **4 通过 / 0 失败**（提供 `VITE_LIVE_API_TOKEN` 时执行） |
| 前端构建 | `vite build` 成功（1940 modules） |
| TypeScript | 全项目 168 条历史错误（较基线 180 下降 12），本次改动文件 0 新增错误 |
| 本次 Mock 测试 | **已移除**（3 个文件 / 55 个用例） |

**结论：RBAC 与已实现业务模块（Agent / Prompt / 知识库 / 工具 / 模型 / 供应商）已完成真实后端联调；Mock 测试已删除，由真实接口契约测试与实时联调测试取代。**

---

## 二、测试环境

| 项 | 值 |
|---|---|
| 操作系统 | Windows 11 Home China 10.0.26200 |
| 后端 | Python 3.12 + FastAPI，`http://127.0.0.1:8080` |
| 数据库 | SQLite `chenguang.db`（已执行 `init_data.py` 同步为 3 角色 / 38 权限点） |
| 前端 | React 19 + TypeScript 5.9 + Vite 7 |
| 前端 API 配置 | `app/.env.local`：`VITE_USE_MOCK=false`、`VITE_API_BASE=http://localhost:8080/api/v1` |
| 测试框架 | 后端 pytest；前端 Vitest 4 + jsdom + Testing Library |
| 演示账号 | `admin` / `123456`（引导超管）；`zhangsan` / `123456`（运营人员） |

---

## 三、测试策略变更

### 3.1 已删除的 Mock 测试

以下用例只验证 Mock 服务的内部实现，联调后不再具备参考价值，已删除：

| 文件 | 用例数 | 删除原因 |
|---|---|---|
| `app/src/test/mock-auth.test.ts` | 7 | 验证 `mockAuthService` 的登录/会话，与真实 `/auth/login`、`/users/me` 无关 |
| `app/src/test/mock-users.test.ts` | 12 | 验证 `mockUserService` 的身份与保护规则，真实规则由后端 `RbacService` 承担 |
| `app/src/test/rbac-ui.test.tsx` | 13 | 依赖 `setMockSession` 与 Mock 用户数据，无法证明真实接口行为 |
| 合计 | **32 个用例**（原报告 55 个用例中的 Mock 依赖部分） | — |

同时移除 `setup.ts` 中的 Mock 用户重置逻辑，并将 `app/.env.test` 调整为 `VITE_USE_MOCK=false`。

### 3.2 保留的前端单元测试（23 个）

| 文件 | 用例数 | 覆盖内容 |
|---|---|---|
| `rbac-catalog.test.ts` | 12 | 38 个权限点、三角色矩阵、权限判定、超管放行、服务端权限优先 |
| `normalize-user.test.ts` | 5 | `/users/me` 多种返回形态归一化、超管权限补全 |
| `api-client.test.ts` | 6 | 响应体业务码 401/403、HTTP 401、错误处理、参数编码 |

### 3.3 新增的联调测试

| 文件 | 用例数 | 说明 |
|---|---|---|
| `test/test_frontend_contract.py` | 11 | 后端真实路由 + RBAC 依赖，验证前端依赖的响应结构与权限行为 |
| `app/src/test/live-api.integration.test.tsx` | 4 | 前端真实 service 层直连运行中的后端；未提供 `VITE_LIVE_API_TOKEN` 时自动跳过 |

---

## 四、真实接口联调结果

### 4.1 三身份 `/users/me`

| 身份 | `role` | 权限数 | 结果 |
|---|---|---|---|
| 管理员 `admin`（引导超管） | `admin` | 38 | 通过 |
| 运营人员 `zhangsan` | `operator` | 29 | 通过 |
| 只读用户（临时创建） | `viewer` | 8 | 通过 |

响应包含 `id`、`username`、`email`、`is_active`、`is_superuser`、`role`、`permissions`，与前端 `CurrentUser` 契约一致。

### 4.2 用户与 RBAC 接口

| 场景 | 调用结果 | 结论 |
|---|---|---|
| 管理员 `GET /users/search` | `code=200`，列表项含 `role_code` 与 `is_superuser` | 通过 |
| 管理员创建 `viewer` 用户 | `code=200`，返回 `role_code=viewer`、`is_superuser=false` | 通过 |
| 缺少 `role_code` 创建用户 | `code=400` | 通过 |
| 管理员 `PUT /users/{id}/role` | `code=200`，返回唯一角色 | 通过 |
| 管理员删除普通用户 | `code=200`，数据真实删除 | 通过（修复后） |
| 管理员 `GET /roles/search` | 3 个角色，权限数 38 / 29 / 8 | 通过 |
| 管理员 `GET /permissions/search` | `total=38`，无废弃权限点 | 通过 |
| 角色/权限写接口 | `code=403`（含超管） | 通过 |
| 未登录访问业务接口 | `code=401` | 通过 |

### 4.3 业务模块权限

| 身份 | `GET /agents` | `POST /agents` | `GET /providers` | Agent 发布/回滚/删除 |
|---|---|---|---|---|
| `admin` | 200 | 200 | 200 | 200 |
| `operator` | 200 | 200 | **403** | 200 |
| `viewer` | 200 | **403** | **403** | **403** |

Agent 版本回滚使用请求体 `{ "version_id": <int> }`，与前端修正后的调用一致。

### 4.4 前端实时联调（Vitest → 真实后端）

| 用例 | 结果 |
|---|---|
| `apiUserService.getUsers` 返回身份字段 | 通过 |
| `apiRbacService` 返回 3 角色 / 38 权限 | 通过 |
| `apiAgentService.getAgents` 分页结构 | 通过 |
| `SystemUsers` 页面经 `/users/me` + `/users/search` 真实渲染 | 通过 |

> 联调用例通过向 `localStorage` 注入已签发 JWT，绕开图形验证码；登录页与验证码流程仍通过手工走查确认。

---

## 五、联调中发现并修复的问题

| # | 问题 | 影响 | 修复 |
|---|---|---|---|
| 1 | 前端版本回滚提交 `{ version }`，后端要求 `{ version_id: int }` | Agent / Prompt 回滚必失败 | 前端改为提交 `version_id`（Agent、Prompt 同步） |
| 2 | 用户页用 `page_size=1000` 统计管理员，后端上限 100 | 用户管理页整体加载失败（HTTP 422） | 改为按 100 分页逐页拉取 |
| 3 | 删除用户时手工删除 `user_roles` 与 ORM 级联重复 | 删除用户 500（`StaleDataError`） | 由 ORM 关系统一清理，移除重复删除 |
| 4 | `init_data.py` 只清理通配权限，遗留 `role:assign` | 权限目录 39 条，与 PRD 38 条不符 | 按权限目录删除所有废弃权限点 |
| 5 | 用户列表未返回 `is_superuser` | 超管标识与前端保护提示不准确 | 后端 `UserRead` / `UserWithRolesRead` 补充该字段 |
| 6 | 供应商编辑时 `api_key` 为空会覆盖已有密钥 | 编辑供应商可能清空 API Key | 留空时不提交 `api_key` |
| 7 | `ApiClient.get` 不支持 `responseType: 'blob'` | 导出类功能无法下载 | 增加 blob 响应处理（接口待后续版本提供） |
| 8 | `init_data.py` 权限裁剪 | 开发库已重新执行为 38 条 | 已验证幂等 |

---

## 六、PRD 验收项对照（联调部分）

| PRD 条目 | 联调证据 |
|---|---|
| AC-01/02/03 创建用户必须指定身份 | 契约测试：合法身份 200；缺失身份 400 |
| AC-04 管理员创建管理员 | 创建接口返回 `role_code`，新用户非超管 |
| AC-05 只读用户无写按钮 | 前端按钮由 `PermissionGate` 控制；后端写接口 403 |
| AC-06/07/08 越权调用 | 运营/只读调用用户删除、创建、设身份均 403 |
| AC-09/10/11 自我保护与最后管理员 | 后端 `RbacService` 校验；前端按钮禁用 |
| AC-12 超管放行 | `/users/me` 返回 38 权限；超管绕过权限点 |
| AC-13 运营业务写 | Agent 创建/发布/回滚/删除 200 |
| AC-14/15 只读业务写 | 只读用户写接口 403 |
| AC-16 运营供应商 | `/providers` 403，前端菜单隐藏 |
| AC-17 存量无角色用户 | `init_data.py` 补 `viewer`，已验证 |
| AC-18 未登录访问 | 业务接口 401 |

---

## 七、静态检查与构建

### 7.1 TypeScript

| 指标 | 基线 | 本次 |
|---|---|---|
| 全项目错误数 | 180 | **168** |
| 本次改动文件新增错误 | — | **0** |

剩余错误集中在历史 `mock/system.ts`、`mock/data/system.ts` 等演示数据文件，与联调改动无关。

### 7.2 ESLint

- 本次改动文件无新增 error；`Providers.tsx` 的未使用异常变量已清理。
- 全量 `npm run lint` 仍有历史遗留错误（73 errors / 24 warnings），集中在旧 Mock 数据与 `no-explicit-any`。

### 7.3 后端测试

```text
88 passed, 2 failed
```

两个失败为既有环境问题，与本次联调无关：

| 用例 | 原因 |
|---|---|
| `test_file_uploader.py::test_upload` | 本机未启动 MinIO |
| `test_jwt.py::test_my_token` | 测试中硬编码的 token 已过期 |

### 7.4 构建

```text
vite v7.3.1 building client environment for production...
✓ 1940 modules transformed.
dist/assets/index-*.js  678.93 kB │ gzip: 187.26 kB
✓ built in 6.23s
```

---

## 八、已知限制

1. **登录验证码无法自动化**：联调测试通过注入 JWT 验证权限与数据链路；图形验证码登录需手工完成。
2. **部分页面后端未提供接口**：`工作台`、`对话日志`、`数据统计`、`API 密钥`、`审计日志`、`告警`、`系统配置` 在 API 文档中无对应端点，继续使用演示数据；用户/角色/权限页面已对接真实后端。
3. **实时测试依赖外部服务**：`live-api.integration.test.tsx` 需要后端运行并提供 `VITE_LIVE_API_TOKEN`，默认跳过，避免 CI 环境误失败。
4. **历史 TS/Lint 债务**：`mock/` 目录中的旧演示数据仍未清理，建议后续单独治理以恢复 `npm run build` / `npm run lint` 全绿。

---

## 九、复现步骤

### 9.1 启动后端并初始化数据

```bash
cd d:/agent_exercises
./.venv/Scripts/python.exe init_data.py
./.venv/Scripts/python.exe -m uvicorn src.main:app --port 8080
```

### 9.2 前端测试

```bash
cd app
npm test
```

### 9.3 实时联调测试（可选）

```bash
cd d:/agent_exercises
TOKEN=$(./.venv/Scripts/python.exe -c "from src.utils.jwt_utils import encode_jwt; print(encode_jwt({'sub':'1'}))")
cd app
VITE_LIVE_API_TOKEN="$TOKEN" npm test
```

### 9.4 手工走查

1. 启动前端 `npm run dev`，使用 `admin` / `123456` 输入验证码登录。
2. 管理员：用户管理页可见身份列与超管标识；创建用户默认只读用户，可设置身份、删除用户。
3. 通过管理员创建 `operator` 与 `viewer` 账号后分别登录：
   - 运营人员：业务模块可写，供应商菜单不可见，系统管理只读；
   - 只读用户：业务写按钮隐藏，直接访问 `/agents/create` 被重定向工作台。
4. 未登录直接访问业务页面被重定向 `/login`。

---

## 十、变更记录

| 版本 | 日期 | 说明 |
|---|---|---|
| 1.0 | 2026-12-02 | Mock 模式前端测试报告（55 用例） |
| 2.0 | 2026-12-03 | 联调版：删除 Mock 测试，新增真实接口契约测试与前端实时联调测试；记录 8 项联调修复 |
