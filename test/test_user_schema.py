import pytest
from pydantic import ValidationError

from src.modules.user.schema import UserCreate, UserRoleUpdate, to_user_read
from src.rbac.schema import UserMeRead


class _FakeRole:
    def __init__(self, code: str):
        self.code = code


class _FakeUser:
    def __init__(self, roles):
        self.id = 1
        self.username = "tester"
        self.email = "tester@example.com"
        self.is_active = True
        self.roles = roles


def test_user_create_role_code_defaults_to_none():
    data = UserCreate(username="u1", email="u1@example.com", password="123456")
    assert data.role_code is None


def test_user_role_update_requires_role_code():
    assert UserRoleUpdate(role_code="admin").role_code == "admin"
    with pytest.raises(ValidationError):
        UserRoleUpdate()


def test_to_user_read_fills_primary_role():
    user = _FakeUser([_FakeRole("admin")])
    assert to_user_read(user).role_code == "admin"


def test_to_user_read_without_role():
    user = _FakeUser([])
    assert to_user_read(user).role_code is None


def test_user_me_permissions_default_empty():
    me = UserMeRead(
        id=1,
        username="u",
        email="u@example.com",
        is_active=True,
        is_superuser=False,
    )
    assert me.role is None
    assert me.permissions == []
