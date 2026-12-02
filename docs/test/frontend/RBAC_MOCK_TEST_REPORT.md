# RBAC 前端 Mock 测试报告

> 项目：辰光Agent平台（前端 `app/`）
> 日期：2026-12-02
> 测试对象：RBAC 三级身份前端模块（`admin` / `operator` / `viewer`）
> 需求依据：[PRD v3](../../prd/PROJECT_PRD_v3.md) 第六、七、八、十一、十三章；[RBAC 地基计划](../../design/plan/rbac-foundation_plan.md)
> 测试类型：Mock 模式组件/服务集成测试（Vitest + jsdom + Testing Library）

---

## 一、测试结论

| 指标 | 结果 |
|---|---|
| 测试文件 | 6 个 |
| 测试用例 | 55 个 |
| 通过 | **55** |
| 失败 | **0** |
| 执行耗时 | 约 5.8 秒 |
| Mock 账号 | `admin` / `operator` / `viewer`，密码均为 `123456` |
| 构建验证 | `vite build` 成功（1944 modules） |
| 类型回归 | 全项目 TS 错误由基线 185 降至 180，RBAC 新增/改造文件 0 错误 |
| 本次代码 Lint | RBAC 新增文件 0 error（全量 Lint 仍有历史遗留错误，见 §7） |

**结论：前端 RBAC 模块在 Mock 模式下满足本期前端验收要求，可以进入与真实后端联调阶段。**

---

## 二、测试环境

| 项 | 值 |
|---|---|
| 操作系统 | Windows 11 Home China 10.0.26200 |
| Node.js | v24.15.0 |
| npm | 11.12.1 |
| 前端框架 | React 19 + TypeScript 5.9 + Vite 7 |
| 测试框架 | Vitest 4.1.12 |
| DOM 环境 | jsdom |
| 组件测试 | @testing-library/react、@testing-library/user-event、@testing-library/jest-dom 7 |
| 运行池 | `vmThreads`（当前 Windows + Node 24 下默认 forks/threads 池无法初始化 runner，已在 `vitest.config.ts` 显式指定） |
| Mock 开关 | `app/.env.test` 中 `VITE_USE_MOCK=true` |

运行命令：

```bash
cd app
npm test          # vitest run
npm run test:watch
```

---

## 三、Mock 身份与账号

| 账号 | 密码 | 身份 | 权限数 | 说明 |
|---|---|---|---|---|
| `admin` | `123456` | 管理员 `admin` | 38 | `is_superuser = true`，供应商与系统管理可写 |
| `operator` | `123456` | 运营人员 `operator` | 29 | 业务模块读写，系统管理只读，无供应商权限 |
| `viewer` | `123456` | 只读用户 `viewer` | 8 | 全模块只读 |
| `zhangsan` | `123456` | 运营人员 | 29 | 列表演示账号 |
| `lisi` | `123456` | 只读用户 | 8 | 列表演示账号 |
| `zhaoliu` | `123456` | 只读用户 | 8 | 停用账号，用于登录失败用例 |

Mock 登录页提供三个身份的一键填充入口；登录后由 `AuthProvider` 调用 `getMe()` 缓存身份与权限集合。

---

## 四、测试范围

### 4.1 覆盖模块

| 层 | 文件 | 验证内容 |
|---|---|---|
| 权限目录 | `src/lib/rbac.ts` | 38 个显式权限点、三角色矩阵、权限判定 |
| 登录与身份 | `src/services/mock/auth.ts`、`src/services/api/auth.ts` | 三角色登录、`/users/me` 归一化、超管权限补全 |
| 用户服务 | `src/services/mock/users.ts` | 创建用户必填身份、身份设置、自我保护、越权 403 |
| RBAC 只读服务 | `src/services/mock/rbac.ts` | 角色与权限目录只读查询 |
| API 客户端 | `src/services/api/client.ts` | 响应体业务码 401/403、HTTP 401、参数编码 |
| 权限展示 | `AuthContext`、`PermissionGate`、`RequirePermission` | 菜单、路由、按钮按权限控制 |
| 系统页面 | `Users.tsx`、`Roles.tsx`、`Permissions.tsx` | 身份列、创建默认只读、只读收缩 |
| 业务页面 | Agent、模型列表 | 写按钮与供应商入口显隐 |

### 4.2 不在本次 Mock 测试范围

- 真实后端接口联调（`VITE_USE_MOCK=false`）与后端 `require_permission` 实际拦截。
- 业务模块 Mock 服务（Agent/Prompt/知识库/工具/模型）内部的 403 模拟；这些模块的最终安全边界由后端保证，前端只验证按钮/入口隐藏与路由拦截。
- 数据级、字段级权限、审计日志接入 RBAC（PRD 非目标 N1/N2/N6）。

---

## 五、详细用例与结果

### 5.1 权限目录与判定（`rbac-catalog.test.ts`，12 例）

| 编号 | 用例 | 预期 | 结果 |
|---|---|---|---|
| CAT-01 | 权限点数量与唯一性 | 共 38 条且编码不重复 | 通过 |
| CAT-02 | 编码格式 | 每条仅含一个冒号，无 `*`、`*:` 通配 | 通过 |
| CAT-03 | 模块数量 | user 5、role 1、permission 1、agent 6、prompt 5、knowledge 6、tool 5、model 4、provider 5 | 通过 |
| CAT-04 | 管理员矩阵 | `admin` 权限集合 = 全部 38 条 | 通过 |
| CAT-05 | 运营人员矩阵 | 29 条；含业务写权限；无 `provider:*`；无用户增删改/设置身份 | 通过 |
| CAT-06 | 只读用户矩阵 | 恰好 8 条 `:list` 权限 | 通过 |
| CAT-07 | 子集校验 | 三角色权限均为目录子集 | 通过 |
| CAT-08 | 超管放行 | 超管可访问任意权限点 | 通过 |
| CAT-09 | 服务端权限优先 | 服务端返回的 `permissions` 覆盖角色矩阵 | 通过 |
| CAT-10 | 矩阵回退 | 无 `permissions` 时按角色计算 | 通过 |
| CAT-11 | 无身份处理 | 未登录/无角色一律 false | 通过 |
| CAT-12 | 角色编码校验 | 仅接受 admin/operator/viewer | 通过 |

### 5.2 Mock 登录与当前用户（`mock-auth.test.ts`，7 例）

| 编号 | 用例 | 预期 | 结果 |
|---|---|---|---|
| AUTH-01 | 管理员登录 | 返回 token；`getMe` 为 admin + 38 权限 + 超管 | 通过 |
| AUTH-02 | 运营人员登录 | 29 权限，无 provider 权限 | 通过 |
| AUTH-03 | 只读用户登录 | 8 权限，无写权限 | 通过 |
| AUTH-04 | 密码错误/用户不存在 | 登录失败 | 通过 |
| AUTH-05 | 停用账号 | 登录失败并提示“账号已被禁用” | 通过 |
| AUTH-06 | 退出登录 | token 清除，`getMe` 失败 | 通过 |
| AUTH-07 | 直接切换身份 | `setMockSession` 可切换演示身份 | 通过 |

### 5.3 Mock 用户服务与保护规则（`mock-users.test.ts`，12 例）

| 编号 | 用例 | 预期 | 结果 |
|---|---|---|---|
| USR-01 | 管理员分页查询 | 6 条用户，含 admin/operator/viewer 身份 | 通过 |
| USR-02 | 关键字搜索 | 命中用户名/邮箱 | 通过 |
| USR-03 | 管理员创建用户 | 身份取自 `role_code`，非超管 | 通过 |
| USR-04 | 管理员创建管理员 | 新管理员角色为 admin，但 `is_superuser=false` | 通过 |
| USR-05 | 缺身份/非法身份 | 返回 400 | 通过 |
| USR-06 | 用户名重复 | 返回 400 | 通过 |
| USR-07 | 运营/只读用户创建 | 返回 403 | 通过 |
| USR-08 | 运营/只读用户删除或设身份 | 返回 403 | 通过 |
| USR-09 | 管理员删除/修改自己 | 返回 400 | 通过 |
| USR-10 | 引导超管保护 | 其他管理员不可删除/降级超管；普通用户可正常删除 | 通过 |
| USR-11 | 设置他人身份 | 成功；非法身份 400 | 通过 |
| USR-12 | 未登录访问 | 返回 401 | 通过 |

### 5.4 API 客户端业务码（`api-client.test.ts`，6 例）

| 编号 | 用例 | 预期 | 结果 |
|---|---|---|---|
| API-01 | 成功响应 | 仅返回 `data` | 通过 |
| API-02 | 响应体 code=403 | 抛出 403 并 toast“无权限执行该操作” | 通过 |
| API-03 | 响应体 code=401 | 清除 token | 通过 |
| API-04 | HTTP 401 | 清除 token | 通过 |
| API-05 | HTTP 500 | 抛出服务端错误，不误判业务码 | 通过 |
| API-06 | GET 参数 | 中文与空格正确编码 | 通过 |

### 5.5 当前用户归一化（`normalize-user.test.ts`，5 例）

| 编号 | 用例 | 预期 | 结果 |
|---|---|---|---|
| NORM-01 | `role` 字符串 | 识别身份并透传权限 | 通过 |
| NORM-02 | `role` 对象 / `roles` 数组 | 均可识别身份 | 通过 |
| NORM-03 | 超管 | 自动补全 38 权限 | 通过 |
| NORM-04 | 缺权限集合 | 按角色矩阵补全 | 通过 |
| NORM-05 | 无身份 | role=null、权限为空 | 通过 |

### 5.6 界面集成测试（`rbac-ui.test.tsx`，13 例）

| 编号 | 用例 | 预期 | 结果 |
|---|---|---|---|
| UI-01 | 菜单按身份过滤 | 管理员见“供应商管理”；运营/只读不可见；三者均见系统管理 | 通过 |
| UI-02 | `PermissionGate` | 无权限内容隐藏，有权限展示 | 通过 |
| UI-03 | 只读用户访问创建路由 | 重定向工作台，不渲染页面 | 通过 |
| UI-04 | 运营人员访问写权限路由 | 正常放行 | 通过 |
| UI-05 | 只读用户用户管理页 | 有身份列；无添加/删除/设置身份；显示只读提示 | 通过 |
| UI-06 | 运营人员用户管理页 | 同样仅查看 | 通过 |
| UI-07 | 管理员创建用户 | 弹窗身份默认“只读用户”，可成功提交 | 通过 |
| UI-08 | 管理员自我保护 | 自己行显示“我”，删除按钮禁用 | 通过 |
| UI-09 | 角色页只读 | 无创建/编辑/删除，保留“查看权限” | 通过 |
| UI-10 | 权限页只读 | 无创建/编辑/删除，权限总数 38 | 通过 |
| UI-11 | 只读用户业务页 | Agent/模型写按钮与供应商入口全部隐藏 | 通过 |
| UI-12 | 运营人员业务页 | 业务写按钮可见，供应商入口隐藏 | 通过 |
| UI-13 | 运营人员访问供应商路由 | 被重定向到工作台 | 通过 |

---

## 六、PRD 验收项对照（前端部分）

| PRD 条目 | 前端落地 | 测试证据 |
|---|---|---|
| AC-01 创建用户选择只读用户 | 创建弹窗身份选择，默认只读 | UI-07 |
| AC-02/03 未传或非法身份 | 后端返回 400，前端展示错误 | USR-05 |
| AC-04 管理员创建管理员 | 身份选项包含管理员，受 `user:create` 控制 | USR-04、CAT-05 |
| AC-05 只读用户无写按钮 | 业务与用户管理写入口隐藏 | UI-05、UI-11 |
| AC-06/07/08 越权调用 | Mock 服务对用户写操作返回 403 | USR-07、USR-08 |
| AC-09 修改自己身份 | 拒绝 | USR-09、UI-08 |
| AC-10 删除自己 | 拒绝/按钮禁用 | USR-09、UI-08 |
| AC-11 最后一个管理员 | 服务端规则保护，前端禁用并提示 | USR-09、USR-10 |
| AC-12 超管放行 | 权限判定与 Mock 登录验证 | CAT-08、AUTH-01 |
| AC-13 运营人员业务写 | 业务写按钮可见、路由放行 | UI-04、UI-12 |
| AC-14/15 只读用户写接口 | 按钮隐藏；Mock 用户服务 403 | UI-11、USR-07/08 |
| AC-16 运营人员供应商 | 菜单与入口不可见，路由由 `provider:list` 拦截 | UI-01、UI-13 |
| AC-18 未登录访问 | API 客户端识别 401 并清 token | API-03、API-04 |

---

## 七、静态检查与构建

### 7.1 TypeScript

| 指标 | 基线（改动前） | 本次改动后 |
|---|---|---|
| 全项目 TS 错误数 | 185 | **180** |
| RBAC 新增/改造文件错误 | — | **0** |

> 本次改造顺带修复了 `system/Users.tsx`、`system/Roles.tsx`、`system/Permissions.tsx` 相关的既有类型错误，因此总数下降 5。剩余 180 条为历史遗留（分析页、对话页、旧系统 Mock 类型、Settings/ApiKeys 等），不影响本次 RBAC 模块。`npm run build` 中的 `tsc -b` 仍会因历史错误失败，前端打包验证改用 `vite build`（成功）。

### 7.2 ESLint

- RBAC 核心新增/改造文件（`lib/`、`contexts/`、`components/`、`services/`、系统三页）：**0 error**。
- 业务页面仅插入 `PermissionGate`，未新增 lint 问题；`tool/Detail.tsx`、`system/Settings.tsx` 等仍存在改动前已存在的 lint 告警。
- 全量 `npm run lint` 仍有 47 个历史错误，集中在旧的 `mock/model.ts`、`mock/prompt.ts`、`mock/system.ts`、`mock/tool.ts`（`no-explicit-any`、未使用参数），与本次改动无关。

### 7.3 构建

```text
vite v7.3.1 building client environment for production...
✓ 1944 modules transformed.
dist/assets/index-*.js  653.33 kB │ gzip: 179.40 kB
✓ built in 6.53s
```

---

## 八、实现要点（供联调参考）

1. **权限单一事实源**：`src/lib/rbac.ts` 定义 38 个权限点、三角色矩阵与 `hasPermission`，与 PRD 第七章一致；后端返回的 `permissions` 优先于前端矩阵。
2. **登录态**：`GET /users/me` 归一化支持 `role` 字符串、`role` 对象、`roles[]` 三种形态；超管自动补全全部权限。
3. **路由守卫**：`RequirePermission` 在 `App.tsx` 按页面声明权限点；无权限重定向工作台并 toast。
4. **菜单**：`DashboardLayout` 按 `agent:list`、`model:list`、`provider:list` 等过滤；供应商菜单仅管理员可见。
5. **按钮**：`PermissionGate` 逐点控制；前端隐藏不作为安全边界。
6. **用户管理**：创建必填身份（默认只读）、列表身份列、设置身份接口 `PUT /users/{id}/role`、自我保护与最后管理员禁用。
7. **只读收缩**：角色/权限页移除全部写入口；API Key/告警/系统配置对非管理员隐藏写操作。
8. **错误处理**：API 客户端同时识别 HTTP 401 与响应体 `code=401`；`code=403` 统一 toast。

> 真实后端联调时请确认：`PUT /api/v1/users/{id}/role` 已实现、`/users/me` 返回 `role` 与 `permissions`、`/users/search` 每项带身份信息（或可被 `apiUserService` 归一化）。

---

## 九、已知限制与后续建议

1. **业务模块 Mock 不模拟 403**：Agent/Prompt/知识库/工具/模型 Mock 服务未做权限断言，测试只验证前端显隐与路由；直接调用真实接口的越权必须由后端拦截（PRD 13.2）。
2. **最后管理员判定依赖全量拉取**：用户页通过 `page_size=1000` 拉取一次用户计算管理员数量；用户量增大后建议后端在列表返回 `is_last_admin` 或在操作时统一返回 400。
3. **jsdom 不等于真实浏览器**：本次 UI 测试覆盖组件渲染与交互，未做真实浏览器截图回归；联调阶段建议补充一次三角色手工走查。
4. **历史 TS/Lint 债务**：建议单独安排清理，以恢复 `npm run build`/`npm run lint` 全绿。
5. **Vitest 运行池**：当前环境需 `pool: 'vmThreads'`；若后续升级 Node/Vitest 可复核是否恢复默认池。

---

## 十、复现步骤（手工 Mock 走查）

```bash
cd app
# 方式一：临时以 Mock 模式启动
VITE_USE_MOCK=true npm run dev
# 方式二：将 app/.env.local 的 VITE_USE_MOCK 改为 true 后启动
npm run dev
```

1. 打开登录页，点击“管理员/运营人员/只读用户”卡片自动填充账号，输入验证码登录。
2. 管理员：可见“供应商管理”、可创建用户、可设置身份；自己与最后管理员操作被禁用。
3. 运营人员：业务模块可写，供应商菜单不可见，系统管理只读。
4. 只读用户：所有业务写按钮隐藏；直接访问 `/agents/create`、`/models/providers` 会被重定向工作台。
5. 退出登录后访问任意受保护页面，跳转 `/login`。
