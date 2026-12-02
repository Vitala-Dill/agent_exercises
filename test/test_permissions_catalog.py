import pytest

from src.rbac.constants import (
    PERMISSION_CATALOG,
    PERMISSION_CODES,
    ROLE_CODES,
    ROLE_PERMISSIONS,
)


def test_permission_catalog_size_and_format():
    assert len(PERMISSION_CODES) == 38
    assert len(PERMISSION_CATALOG) == 38
    for code, name, description in PERMISSION_CATALOG:
        assert code.count(":") == 1
        assert name
        assert isinstance(description, str)


def test_no_wildcard_permission_codes():
    for code in PERMISSION_CODES:
        assert code != "*"
        assert not code.endswith(":*")


def test_admin_has_all_permissions():
    assert ROLE_PERMISSIONS["admin"] == PERMISSION_CODES


def test_operator_matrix():
    operator = ROLE_PERMISSIONS["operator"]
    assert len(operator) == 29
    assert {"agent:create", "knowledge:upload", "model:update", "tool:test"} <= operator
    assert not any(code.startswith("provider:") for code in operator)
    assert not {
        "user:create",
        "user:update",
        "user:delete",
        "user:assign_role",
    } & operator


def test_viewer_matrix():
    assert ROLE_PERMISSIONS["viewer"] == {
        "agent:list",
        "prompt:list",
        "knowledge:list",
        "tool:list",
        "model:list",
        "user:list",
        "role:list",
        "permission:list",
    }


def test_role_sets_are_subsets_of_catalog():
    for code in ROLE_CODES:
        assert ROLE_PERMISSIONS[code] <= PERMISSION_CODES


@pytest.mark.parametrize("code", list(ROLE_CODES))
def test_role_codes_are_fixed(code):
    assert code in {"admin", "operator", "viewer"}
