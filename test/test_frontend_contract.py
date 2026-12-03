"""前端联调契约测试。

以真实路由 + 真实 RBAC 依赖验证前端服务层依赖的响应结构与权限行为，
覆盖 /users/me、分页列表、身份设置、角色/权限只读接口以及版本回滚参数。
"""

import pytest

ROLE_PERMISSION_COUNTS = {
    "admin": 38,
    "operator": 29,
    "viewer": 8,
}


@pytest.mark.asyncio
@pytest.mark.parametrize("role_key,expected_count", ROLE_PERMISSION_COUNTS.items())
async def test_users_me_contract(client, headers_for, role_key, expected_count):
    response = await client.get("/api/v1/users/me", headers=headers_for(role_key))
    body = response.json()
    assert body["code"] == 200

    data = body["data"]
    assert {"id", "username", "email", "is_active", "is_superuser", "role", "permissions"} <= set(data)
    assert data["role"] == role_key
    assert len(data["permissions"]) == expected_count
    assert len(set(data["permissions"])) == expected_count


@pytest.mark.asyncio
async def test_user_page_contract(client, headers_for):
    response = await client.get(
        "/api/v1/users/search",
        headers=headers_for("admin"),
        params={"page": 1, "page_size": 5},
    )
    body = response.json()
    assert body["code"] == 200

    data = body["data"]
    assert {"items", "total", "page", "page_size"} <= set(data)
    assert data["page"] == 1
    assert data["page_size"] == 5
    for item in data["items"]:
        assert {"id", "username", "email", "is_active", "is_superuser", "role_code"} <= set(item)


@pytest.mark.asyncio
async def test_user_create_and_set_role_contract(client, headers_for):
    created = await client.post(
        "/api/v1/users",
        headers=headers_for("admin"),
        json={
            "username": "contract_viewer",
            "email": "contract_viewer@example.com",
            "password": "123456",
            "role_code": "viewer",
        },
    )
    body = created.json()
    assert body["code"] == 200
    assert body["data"]["role_code"] == "viewer"
    assert body["data"]["is_superuser"] is False
    user_id = body["data"]["id"]

    detail = await client.get(f"/api/v1/users/{user_id}", headers=headers_for("admin"))
    assert detail.json()["data"]["roles"][0]["code"] == "viewer"

    updated = await client.put(
        f"/api/v1/users/{user_id}/role",
        headers=headers_for("admin"),
        json={"role_code": "operator"},
    )
    assert updated.json()["code"] == 200
    assert updated.json()["data"]["roles"][0]["code"] == "operator"


@pytest.mark.asyncio
async def test_create_user_without_role_code_rejected(client, headers_for):
    response = await client.post(
        "/api/v1/users",
        headers=headers_for("admin"),
        json={
            "username": "contract_norole",
            "email": "contract_norole@example.com",
            "password": "123456",
        },
    )
    assert response.json()["code"] == 400


@pytest.mark.asyncio
async def test_admin_can_delete_user_contract(client, headers_for):
    headers = headers_for("admin")
    created = await client.post(
        "/api/v1/users",
        headers=headers,
        json={
            "username": "contract_deletable",
            "email": "contract_deletable@example.com",
            "password": "123456",
            "role_code": "viewer",
        },
    )
    user_id = created.json()["data"]["id"]

    deleted = await client.delete(f"/api/v1/users/{user_id}", headers=headers)
    assert deleted.json()["code"] == 200

    missing = await client.get(f"/api/v1/users/{user_id}", headers=headers)
    assert missing.json()["code"] == 404


@pytest.mark.asyncio
async def test_rbac_catalog_contract(client, headers_for):
    roles = await client.get("/api/v1/roles/search", headers=headers_for("admin"))
    role_data = roles.json()["data"]
    assert role_data["total"] == 3
    counts = {item["code"]: len(item["permissions"]) for item in role_data["items"]}
    assert counts == ROLE_PERMISSION_COUNTS

    permissions = await client.get(
        "/api/v1/permissions/search",
        headers=headers_for("admin"),
        params={"page": 1, "page_size": 100},
    )
    permission_data = permissions.json()["data"]
    assert permission_data["total"] == 38
    for item in permission_data["items"]:
        assert {"id", "code", "name", "description"} <= set(item)


@pytest.mark.asyncio
async def test_disabled_rbac_writes_return_403(client, headers_for):
    headers = headers_for("admin")
    assert (await client.post("/api/v1/roles", headers=headers, json={})).json()["code"] == 403
    assert (await client.put("/api/v1/roles/1", headers=headers, json={})).json()["code"] == 403
    assert (await client.delete("/api/v1/roles/1", headers=headers)).json()["code"] == 403
    assert (await client.post("/api/v1/permissions", headers=headers, json={})).json()["code"] == 403
    assert (await client.delete("/api/v1/permissions/1", headers=headers)).json()["code"] == 403


@pytest.mark.asyncio
async def test_agent_version_rollback_contract(client, headers_for):
    headers = headers_for("operator")
    created = await client.post(
        "/api/v1/agents",
        headers=headers,
        json={"name": "contract_agent", "type": "conversation"},
    )
    agent_id = created.json()["data"]["id"]

    published = await client.post(
        f"/api/v1/agents/{agent_id}/publish",
        headers=headers,
        json={"changelog": "contract"},
    )
    assert published.json()["code"] == 200

    versions = await client.get(f"/api/v1/agents/{agent_id}/versions", headers=headers)
    version_items = versions.json()["data"]
    assert version_items
    version_id = version_items[0]["id"]

    rolled_back = await client.post(
        f"/api/v1/agents/{agent_id}/rollback",
        headers=headers,
        json={"version_id": version_id},
    )
    assert rolled_back.json()["code"] == 200
    assert rolled_back.json()["data"]["version"] == version_items[0]["version"]


@pytest.mark.asyncio
async def test_prompt_version_rollback_contract(client, headers_for):
    headers = headers_for("operator")
    created = await client.post(
        "/api/v1/prompts",
        headers=headers,
        json={"name": "contract_prompt", "content": "hello"},
    )
    prompt_id = created.json()["data"]["id"]

    published = await client.post(
        f"/api/v1/prompts/{prompt_id}/publish",
        headers=headers,
        json={"changelog": "contract"},
    )
    assert published.json()["code"] == 200

    versions = await client.get(f"/api/v1/prompts/{prompt_id}/versions", headers=headers)
    version_items = versions.json()["data"]
    assert version_items
    version_id = version_items[0]["id"]

    rolled_back = await client.post(
        f"/api/v1/prompts/{prompt_id}/rollback",
        headers=headers,
        json={"version_id": version_id},
    )
    assert rolled_back.json()["code"] == 200
