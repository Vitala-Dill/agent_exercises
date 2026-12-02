from pydantic import BaseModel


class UserMeRead(BaseModel):
    """登录用户自描述：身份 + 权限编码集合，供前端控制菜单与按钮。"""

    id: int
    username: str
    email: str
    is_active: bool
    is_superuser: bool
    role: str | None = None
    permissions: list[str] = []
