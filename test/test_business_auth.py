import pytest

READ_ENDPOINTS = [
    "/api/v1/agents",
    "/api/v1/prompts",
    "/api/v1/knowledge-bases",
    "/api/v1/tools",
    "/api/v1/models",
]


@pytest.mark.asyncio
@pytest.mark.parametrize("url", READ_ENDPOINTS)
async def test_business_read_open_to_all_identities(client, headers_for, anon_headers, url):
    for key in ("admin", "operator", "viewer"):
        response = await client.get(url, headers=headers_for(key))
        assert response.json()["code"] == 200, (url, key)

    anon = await client.get(url, headers=anon_headers)
    assert anon.json()["code"] == 401, url


@pytest.mark.asyncio
async def test_provider_read_admin_only(client, headers_for, anon_headers):
    admin = await client.get("/api/v1/providers", headers=headers_for("admin"))
    assert admin.json()["code"] == 200

    for key in ("operator", "viewer"):
        response = await client.get("/api/v1/providers", headers=headers_for(key))
        assert response.json()["code"] == 403

    anon = await client.get("/api/v1/providers", headers=anon_headers)
    assert anon.json()["code"] == 401


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("url", "payload"),
    [
        ("/api/v1/agents", {"name": "a1", "type": "conversation"}),
        ("/api/v1/prompts", {"name": "p1", "content": "hello"}),
        ("/api/v1/tools", {"name": "t1", "type": "builtin"}),
        ("/api/v1/knowledge-bases", {"name": "kb1"}),
        ("/api/v1/models", {"name": "m1", "model_id": "m1", "provider_id": 1}),
    ],
)
async def test_business_write_permissions(client, headers_for, url, payload):
    viewer = await client.post(url, headers=headers_for("viewer"), json=payload)
    assert viewer.json()["code"] == 403, url

    # operator 对模型/知识库等业务模块应放行；模型因供应商不存在会进入业务校验，
    # 只要不是 403 即说明权限层已放行
    operator = await client.post(url, headers=headers_for("operator"), json=payload)
    assert operator.json()["code"] != 403, url


@pytest.mark.asyncio
async def test_provider_write_admin_only(client, headers_for):
    payload = {"name": "prov1", "type": "openai", "endpoint": "https://example.com"}
    for key in ("operator", "viewer"):
        response = await client.post("/api/v1/providers", headers=headers_for(key), json=payload)
        assert response.json()["code"] == 403

    admin = await client.post("/api/v1/providers", headers=headers_for("admin"), json=payload)
    assert admin.json()["code"] == 200


@pytest.mark.asyncio
async def test_operator_can_create_model(client, headers_for):
    provider = await client.post(
        "/api/v1/providers",
        headers=headers_for("admin"),
        json={"name": "prov", "type": "openai", "endpoint": "https://example.com"},
    )
    provider_id = provider.json()["data"]["id"]

    response = await client.post(
        "/api/v1/models",
        headers=headers_for("operator"),
        json={"name": "model", "model_id": "gpt-x", "provider_id": provider_id},
    )
    assert response.json()["code"] == 200


@pytest.mark.asyncio
async def test_agent_operate_and_publish_permissions(client, headers_for):
    created = await client.post(
        "/api/v1/agents",
        headers=headers_for("operator"),
        json={"name": "agent", "type": "conversation"},
    )
    agent_id = created.json()["data"]["id"]

    viewer_start = await client.post(
        f"/api/v1/agents/{agent_id}/start", headers=headers_for("viewer")
    )
    assert viewer_start.json()["code"] == 403

    operator_start = await client.post(
        f"/api/v1/agents/{agent_id}/start", headers=headers_for("operator")
    )
    assert operator_start.json()["code"] == 200

    viewer_publish = await client.post(
        f"/api/v1/agents/{agent_id}/publish", headers=headers_for("viewer"), json={"changelog": "x"}
    )
    assert viewer_publish.json()["code"] == 403

    operator_publish = await client.post(
        f"/api/v1/agents/{agent_id}/publish", headers=headers_for("operator"), json={"changelog": "x"}
    )
    assert operator_publish.json()["code"] == 200


@pytest.mark.asyncio
async def test_agent_delete_permission(client, headers_for):
    created = await client.post(
        "/api/v1/agents", headers=headers_for("operator"), json={"name": "agent", "type": "conversation"}
    )
    agent_id = created.json()["data"]["id"]

    viewer = await client.delete(f"/api/v1/agents/{agent_id}", headers=headers_for("viewer"))
    assert viewer.json()["code"] == 403

    operator = await client.delete(f"/api/v1/agents/{agent_id}", headers=headers_for("operator"))
    assert operator.json()["code"] == 200


@pytest.mark.asyncio
async def test_knowledge_upload_permission(client, headers_for, anon_headers):
    files = {"file": ("demo.txt", b"hello", "text/plain")}
    viewer = await client.post(
        "/api/v1/knowledge-bases/1/documents", headers=headers_for("viewer"), files=files
    )
    assert viewer.json()["code"] == 403

    anon = await client.post(
        "/api/v1/knowledge-bases/1/documents", headers=anon_headers, files=files
    )
    assert anon.json()["code"] == 401


@pytest.mark.asyncio
async def test_knowledge_retrieval_test_permission(client, headers_for):
    response = await client.post(
        "/api/v1/knowledge-bases/1/retrieval-test",
        headers=headers_for("viewer"),
        json={"query": "hello"},
    )
    assert response.json()["code"] == 403

    operator = await client.post(
        "/api/v1/knowledge-bases/1/retrieval-test",
        headers=headers_for("operator"),
        json={"query": "hello"},
    )
    assert operator.json()["code"] != 403
