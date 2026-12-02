# RBAC 后端单元测试报告

> 报告日期：2026-12-02
> 被测模块：`src/rbac/` 及 RBAC 相关改造（用户、角色、权限、业务路由、初始化迁移）
> 需求基线：[PROJECT_PRD_v3.md](../../prd/PROJECT_PRD_v3.md)
> 实施计划：[docs/design/plan/](../../design/plan/)

---

## 一、测试结论

| 项目 | 结果 |
|---|---|
| RBAC 范围测试 | **70 项全部通过**（0 失败） |
| 全量后端测试 | 79 项收集，77 通过，2 失败（均为与本期无关的既有环境依赖用例） |
| 阻塞缺陷 | 无 |
| 结论 | RBAC 后端实现通过本期单元测试，可进入前端联调与验收 |

全量测试中的 2 项失败说明：

| 用例 | 失败原因 | 与本期关系 |
|---|---|---|
| `test/test_jwt.py::test_my_token` | 用例内置的 JWT 令牌 `exp` 为 2026-03，运行日已过期 | 无关，既有用例 |
| `test/test_file_uploader.py::test_upload` | 需要本地 MinIO 服务，测试环境未启动 | 无关，环境依赖用例 |

以上两项在本次改造前即不具备稳定可运行条件，未纳入本期验收口径。

---

## 二、测试环境

| 项 | 值 |
|---|---|
| 操作系统 | Windows 11 |
| Python | 3.12.7（项目虚拟环境 `.venv`） |
| FastAPI | 0.135.1 |
| SQLAlchemy | 2.0.48（async） |
| Pydantic | 2.12.5 |
| pytest / pytest-asyncio | 9.0.2 / 1.3.0 |
| 测试数据库 | SQLite（`sqlite+aiosqlite`，每个用例独立临时文件） |
| HTTP 客户端 | httpx `AsyncClient` + `ASGITransport` |

执行命令：

```bash
# RBAC 范围（报告口径）
.venv/Scripts/python.exe -m pytest \
  test/test_permissions_catalog.py test/test_rbac_fixtures.py test/test_permission_deps.py \
  test/test_user_schema.py test/test_user_identity.py test/test_role_auth.py \
  test/test_permission_auth.py test/test_business_auth.py test/test_init_data.py -q

# 全量回归
.venv/Scripts/python.exe -m pytest -q
```

---

## 三、测试用例分布

| 测试文件 | 用例数 | 覆盖内容 |
|---|---:|---|
| `test/test_permissions_catalog.py` | 9 | 权限点目录 38 条、无通配符、三类角色权限矩阵 |
| `test/test_rbac_fixtures.py` | 3 | 测试夹具数据完整性、登录态、超管账号 |
| `test/test_permission_deps.py` | 6 | 权限聚合去重、`require_permission`、`deny_operation`、404 口径、伪造字段无效 |
| `test/test_user_schema.py` | 5 | `role_code` 可选/必填、`to_user_read`、`UserMeRead` 默认值 |
| `test/test_user_identity.py` | 20 | 创建指定身份、设置身份、自我保护、最后管理员、删除、`/users/me` |
| `test/test_role_auth.py` | 3 | 角色只读、匿名 401、写接口停用 |
| `test/test_permission_auth.py` | 3 | 权限只读、匿名 401、写接口停用 |
| `test/test_business_auth.py` | 17 | 六大业务模块读/写/动作权限、供应商仅管理员、知识库上传 |
| `test/test_init_data.py` | 4 | 初始化定义、通配清理、角色权限重建、用户身份收敛、幂等 |
| **合计** | **70** | |

---

## 四、关键场景与验收对照

| PRD 验收项 | 测试落点 | 结果 |
|---|---|---|
| AC-01 管理员创建只读用户 | `test_user_identity.py::test_admin_creates_viewer` | 通过 |
| AC-02 创建用户不传身份返回 400 | `test_create_without_role_returns_400` | 通过 |
| AC-03 非法身份返回 400 | `test_create_with_invalid_role_returns_400` | 通过 |
| AC-04 管理员创建管理员（非超管） | `test_admin_creates_admin_without_superuser` | 通过 |
| AC-06 非管理员删除用户 403 | `test_delete_requires_admin` | 通过 |
| AC-07 非管理员创建用户 403 | `test_create_requires_admin_permission` | 通过 |
| AC-08 非管理员提升自己 403 | `test_set_role_requires_admin` | 通过 |
| AC-09 管理员修改自己身份被拒 | `test_cannot_change_own_role` | 通过 |
| AC-10 管理员删除自己被拒 | `test_cannot_delete_self` | 通过 |
| AC-11 最后管理员保护 | `test_last_admin_cannot_be_demoted`、`test_last_admin_cannot_be_deleted` | 通过 |
| AC-12 超管放行 | `test_permission_deps.py::test_require_permission_matrix` | 通过 |
| AC-13 运营人员业务写放行 | `test_business_auth.py` 写入用例 | 通过 |
| AC-14 只读用户业务写 403 | `test_business_auth.py` 写入用例 | 通过 |
| AC-15 只读用户模型写 403 | `test_business_write_permissions`（models） | 通过 |
| AC-16 运营人员供应商 403 | `test_provider_read_admin_only`、`test_provider_write_admin_only` | 通过 |
| AC-17 无角色用户迁移为只读 | `test_sync_rbac_converges_users_to_single_identity` | 通过 |
| AC-18 未登录返回 401 | 各模块匿名用例 | 通过 |
| 13.2 伪造 `is_superuser` / `role_code` 无效 | `test_forged_fields_do_not_escalate` | 通过 |
| 12.1 / 12.2 初始化与迁移幂等 | `test_init_data.py` | 通过 |

---

## 五、实现要点验证

1. **统一权限事实源**：`src/rbac/constants.py` 定义 38 个显式权限点与三角色矩阵，初始化、测试与鉴权共用同一份数据，无第二份硬编码。
2. **路由级鉴权**：`src/rbac/deps.py` 提供 `require_permission(code)` 与 `deny_operation`；所有非白名单接口均挂载权限依赖，判定不下沉到 Service。
3. **身份闭环**：创建用户强制 `role_code`；新增 `PUT /users/{id}/role`；禁止修改/删除自己、禁止变更/删除超管、保护最后管理员。
4. **只读收缩**：角色、权限写接口保留路径并统一返回业务 403，超管亦不可调用。
5. **登录态口径**：缺少或失效 token 统一返回 HTTP 200 + `code=401`；用户不存在返回 `code=404`。
6. **初始化幂等**：`sync_rbac` 每次启动清理通配权限、重建角色权限、收敛用户唯一身份；重复执行数据量稳定（3 角色 / 38 权限 / 75 关联）。

---

## 六、测试隔离方式

- 每个测试用例创建独立的临时 SQLite 文件库，用例结束自动清理。
- 通过 `app.dependency_overrides[get_db]` 注入测试会话，不读写开发库 `chenguang.db`。
- 鉴权 token 由 `encode_jwt({"sub": str(user_id)})` 直接生成，不依赖验证码与登录接口。
- 测试夹具从 `src/rbac/constants.py` 读取权限与角色矩阵，避免与实现产生数据漂移。

---

## 七、未覆盖范围

| 项 | 说明 |
|---|---|
| 登录 / 验证码链路 | 本期单元测试直接生成 JWT，登录接口回归由既有用例与前端联调覆盖 |
| 前端菜单、路由、按钮控制 | 前端计划单独实施，不属于后端单测范围 |
| MySQL 方言专项 | MVP 使用 SQLite；ORM 与查询保持方言无关，上线切换 MySQL 需另行执行集成验证 |
| 并发场景 | 最后管理员计数为请求内校验，未覆盖高并发下的竞态；本期按单实例管理场景验收 |

---

## 八、复现与维护

- 新增权限点只需修改 `src/rbac/constants.py`，同步更新 `test/test_permissions_catalog.py` 的数量断言。
- 新增受保护接口必须挂载 `Depends(require_permission("模块:操作"))`，并在 `test/test_business_auth.py` 或对应模块测试中补充 401/403 用例。
- 测试报告随实现变更更新，历史结论以最新报告为准。
