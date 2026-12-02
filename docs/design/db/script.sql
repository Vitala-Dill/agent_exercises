-- =============================================================================
-- 辰光Agent平台 — 数据库建库建表脚本
-- 目标库：SQLite（MVP 版本）
-- 上线切换：MySQL 8.x（字段类型的 MySQL 对应值见文件末尾「MySQL 迁移映射」）
-- 依赖：无；执行顺序即文件顺序
-- 说明：
--   1. SQLite 只有 INTEGER PRIMARY KEY 才支持自增，因此主键统一为 INTEGER；
--      MySQL 生产库迁移时改为 BIGINT AUTO_INCREMENT。
--   2. JSON 字段在 SQLite 中以 TEXT 存储（应用层序列化）；MySQL 使用 JSON。
--   3. 布尔字段在 SQLite 中以 INTEGER 0/1 存储；MySQL 使用 TINYINT(1)。
--   4. 时间默认值使用 CURRENT_TIMESTAMP（UTC）；应用层按需本地化。
--   5. 本脚本包含 DROP TABLE，仅供初始化/重建使用，请勿在生产库直接执行。
-- =============================================================================

PRAGMA foreign_keys = ON;

-- -----------------------------------------------------------------------------
-- 0. 清理旧对象（依赖关系逆序）
-- -----------------------------------------------------------------------------
DROP TABLE IF EXISTS agent_versions;
DROP TABLE IF EXISTS agents;
DROP TABLE IF EXISTS segments;
DROP TABLE IF EXISTS documents;
DROP TABLE IF EXISTS knowledge_bases;
DROP TABLE IF EXISTS prompt_versions;
DROP TABLE IF EXISTS prompts;
DROP TABLE IF EXISTS tools;
DROP TABLE IF EXISTS models;
DROP TABLE IF EXISTS model_providers;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS user_roles;
DROP TABLE IF EXISTS permissions;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS users;

-- -----------------------------------------------------------------------------
-- 1. RBAC：用户 / 角色 / 权限
-- -----------------------------------------------------------------------------

-- 用户表
CREATE TABLE users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    username        VARCHAR(50)  NOT NULL,
    email           VARCHAR(100) NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    is_active       INTEGER      NOT NULL DEFAULT 1,   -- 0=禁用 1=启用
    is_superuser    INTEGER      NOT NULL DEFAULT 0,   -- 0=否   1=超级管理员
    last_login      DATETIME     NULL,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX ix_users_username ON users (username);
CREATE UNIQUE INDEX ix_users_email    ON users (email);

-- 角色表（本期固定 admin / operator / viewer，不允许自定义）
CREATE TABLE roles (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    code        VARCHAR(100) NOT NULL UNIQUE,          -- admin / operator / viewer
    name        VARCHAR(100) NOT NULL,
    description VARCHAR(200) NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 权限点表（模块:操作，共 38 条，禁止通配符）
CREATE TABLE permissions (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    code        VARCHAR(100) NOT NULL UNIQUE,          -- 如 user:create
    name        VARCHAR(100) NOT NULL,
    description VARCHAR(200) NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 用户-角色关联（一个用户本期仅一个角色，复合主键防重复）
CREATE TABLE user_roles (
    user_id INTEGER NOT NULL,
    role_id INTEGER NOT NULL,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE
);

-- 角色-权限关联（复合主键防重复）
CREATE TABLE role_permissions (
    role_id       INTEGER NOT NULL,
    permission_id INTEGER NOT NULL,
    PRIMARY KEY (role_id, permission_id),
    FOREIGN KEY (role_id)       REFERENCES roles (id)       ON DELETE CASCADE,
    FOREIGN KEY (permission_id) REFERENCES permissions (id) ON DELETE CASCADE
);

-- -----------------------------------------------------------------------------
-- 2. 模型管理：供应商 / 模型
-- -----------------------------------------------------------------------------

-- 模型供应商表
CREATE TABLE model_providers (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        VARCHAR(100) NOT NULL,
    type        VARCHAR(50)  NOT NULL,                 -- openai/anthropic/aliyun/azure/local/custom
    status      VARCHAR(50)  NOT NULL DEFAULT 'disconnected', -- connected/disconnected/error
    endpoint    VARCHAR(500) NOT NULL,
    api_key     TEXT         NULL,                     -- 敏感字段，应用层加密存储
    description VARCHAR(500) NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 大语言模型表
CREATE TABLE models (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name           VARCHAR(100) NOT NULL,              -- 显示名称
    model_id       VARCHAR(100) NOT NULL UNIQUE,       -- 标识符，如 gpt-4o
    provider_id    INTEGER      NOT NULL,
    capabilities   VARCHAR(500) NULL,                  -- 逗号分隔: function_call,vision,streaming
    context_length INTEGER      NOT NULL DEFAULT 4096,
    status         VARCHAR(50)  NOT NULL DEFAULT 'available', -- available/unavailable/rate_limited
    input_price    NUMERIC(10,6) NOT NULL DEFAULT 0,   -- 每 1K tokens
    output_price   NUMERIC(10,6) NOT NULL DEFAULT 0,
    currency       VARCHAR(10)  NOT NULL DEFAULT 'USD',
    is_default     INTEGER      NOT NULL DEFAULT 0,
    description    TEXT         NULL,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (provider_id) REFERENCES model_providers (id) ON DELETE CASCADE
);

CREATE INDEX ix_models_provider_id ON models (provider_id);

-- -----------------------------------------------------------------------------
-- 3. Prompt 管理
-- -----------------------------------------------------------------------------

-- Prompt 模板表
CREATE TABLE prompts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        VARCHAR(200) NOT NULL,
    description VARCHAR(500) NULL,
    category    VARCHAR(50)  NOT NULL DEFAULT 'general',
    tags        TEXT         NULL,                     -- JSON 数组
    content     TEXT         NOT NULL,
    variables   TEXT         NULL,                     -- JSON 数组
    version     VARCHAR(50)  NOT NULL DEFAULT 'v0.1',
    status      VARCHAR(50)  NOT NULL DEFAULT 'draft', -- draft/published
    created_by  VARCHAR(100) NULL,
    created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Prompt 版本表（发布时保存内容快照）
CREATE TABLE prompt_versions (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_id    INTEGER      NOT NULL,
    version      VARCHAR(50)  NOT NULL,
    content      TEXT         NOT NULL,
    changelog    VARCHAR(500) NULL,
    is_current   INTEGER      NOT NULL DEFAULT 0,
    published_by VARCHAR(100) NULL,
    published_at DATETIME     NULL,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (prompt_id) REFERENCES prompts (id) ON DELETE CASCADE
);

CREATE INDEX ix_prompt_versions_prompt_id ON prompt_versions (prompt_id);

-- -----------------------------------------------------------------------------
-- 4. 知识库：知识库 / 文档 / 分段
-- -----------------------------------------------------------------------------

-- 知识库表
CREATE TABLE knowledge_bases (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    name                 VARCHAR(200) NOT NULL,
    description          VARCHAR(500) NULL,
    status               VARCHAR(50)  NOT NULL DEFAULT 'empty', -- ready/indexing/error/empty
    document_count       INTEGER      NOT NULL DEFAULT 0,
    segment_count        INTEGER      NOT NULL DEFAULT 0,
    embedding_model      VARCHAR(100) NOT NULL DEFAULT 'text-embedding-ada-002',
    -- 分段策略
    chunk_method         VARCHAR(20)  NOT NULL DEFAULT 'fixed',  -- fixed/sentence/paragraph
    chunk_size           INTEGER      NOT NULL DEFAULT 500,
    chunk_overlap        INTEGER      NOT NULL DEFAULT 50,
    -- 检索策略
    retrieval_strategy   VARCHAR(20)  NOT NULL DEFAULT 'hybrid', -- vector/fulltext/hybrid
    top_k                INTEGER      NOT NULL DEFAULT 5,
    similarity_threshold REAL         NOT NULL DEFAULT 0.7,
    created_by           VARCHAR(100) NULL,
    created_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 文档表
CREATE TABLE documents (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    knowledge_base_id INTEGER      NOT NULL,
    file_name         VARCHAR(500) NOT NULL,
    file_type         VARCHAR(50)  NOT NULL,           -- pdf/docx/md/txt/html/csv
    file_size         VARCHAR(50)  NULL,               -- 原始展示值，如 "4.2 KB"
    minio_path        VARCHAR(1000) NULL,
    status            VARCHAR(50)  NOT NULL DEFAULT 'pending', -- pending/processing/completed/failed
    segment_count     INTEGER      NOT NULL DEFAULT 0,
    word_count        INTEGER      NOT NULL DEFAULT 0,
    error_message     TEXT         NULL,
    uploaded_by       VARCHAR(100) NULL,
    processed_at      DATETIME     NULL,
    created_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (knowledge_base_id) REFERENCES knowledge_bases (id) ON DELETE CASCADE
);

CREATE INDEX ix_documents_knowledge_base_id ON documents (knowledge_base_id);

-- 文档分段表
CREATE TABLE segments (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    knowledge_base_id INTEGER NOT NULL,
    document_id       INTEGER NOT NULL,
    position          INTEGER NOT NULL,                -- 在文档中的顺序，从 1 开始
    content           TEXT    NOT NULL,
    word_count        INTEGER NOT NULL DEFAULT 0,
    token_count       INTEGER NOT NULL DEFAULT 0,
    hit_count         INTEGER NOT NULL DEFAULT 0,
    created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (knowledge_base_id) REFERENCES knowledge_bases (id) ON DELETE CASCADE,
    FOREIGN KEY (document_id)       REFERENCES documents (id)       ON DELETE CASCADE
);

CREATE INDEX ix_segments_knowledge_base_id ON segments (knowledge_base_id);
CREATE INDEX ix_segments_document_id       ON segments (document_id);

-- -----------------------------------------------------------------------------
-- 5. 工具管理
-- -----------------------------------------------------------------------------

CREATE TABLE tools (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    name                VARCHAR(200) NOT NULL UNIQUE,
    description         TEXT         NULL,
    type                VARCHAR(50)  NOT NULL,         -- builtin/http_api/custom_function
    status              VARCHAR(50)  NOT NULL DEFAULT 'disabled', -- enabled/disabled/error
    config              TEXT         NULL,             -- JSON，因类型而异
    function_definition TEXT         NULL,             -- JSON，OpenAI Function Calling 格式
    call_count_7d       INTEGER      NOT NULL DEFAULT 0,
    success_rate        NUMERIC(5,2) NOT NULL DEFAULT 0,
    avg_latency         INTEGER      NOT NULL DEFAULT 0, -- 毫秒
    created_by          VARCHAR(100) NULL,
    created_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- -----------------------------------------------------------------------------
-- 6. Agent 管理
-- -----------------------------------------------------------------------------

-- Agent 表
CREATE TABLE agents (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          VARCHAR(200) NOT NULL,
    description   TEXT         NULL,
    type          VARCHAR(50)  NOT NULL,               -- conversation/tool/analysis/creative/workflow
    status        VARCHAR(50)  NOT NULL DEFAULT 'draft', -- active/inactive/error/draft
    model_id      INTEGER      NULL,
    config        TEXT         NULL,                   -- JSON，Agent 完整配置
    success_rate  NUMERIC(5,2) NOT NULL DEFAULT 0,
    call_count_7d INTEGER      NOT NULL DEFAULT 0,
    version       VARCHAR(50)  NOT NULL DEFAULT 'v0.1',
    created_by    VARCHAR(100) NULL,
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (model_id) REFERENCES models (id) ON DELETE SET NULL
);

CREATE INDEX ix_agents_model_id ON agents (model_id);

-- Agent 版本表（发布时保存配置快照）
CREATE TABLE agent_versions (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id     INTEGER      NOT NULL,
    version      VARCHAR(50)  NOT NULL,
    config       TEXT         NULL,                    -- JSON 快照
    changelog    VARCHAR(500) NULL,
    is_current   INTEGER      NOT NULL DEFAULT 0,
    published_by VARCHAR(100) NULL,
    published_at DATETIME     NULL,
    created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agent_id) REFERENCES agents (id) ON DELETE CASCADE
);

CREATE INDEX ix_agent_versions_agent_id ON agent_versions (agent_id);

-- =============================================================================
-- MySQL 迁移映射（上线时据此改写 DDL）
-- -----------------------------------------------------------------------------
-- INTEGER PRIMARY KEY AUTOINCREMENT  → BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY
-- VARCHAR(n)                         → 原样保留（统一 utf8mb4）
-- TEXT                               → TEXT（长文本可用 LONGTEXT）
-- DATETIME DEFAULT CURRENT_TIMESTAMP → DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
--   updated_at                       → DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
--                                        ON UPDATE CURRENT_TIMESTAMP
-- INTEGER 0/1（布尔）                → TINYINT(1) NOT NULL DEFAULT 0
-- REAL                               → DOUBLE
-- NUMERIC(5,2) / NUMERIC(10,6)       → DECIMAL(5,2) / DECIMAL(10,6)
-- JSON 字段（TEXT）                  → JSON
-- CREATE UNIQUE INDEX                → UNIQUE KEY（或建表内联）
-- 外键 ON DELETE CASCADE / SET NULL  → 原样保留（InnoDB）
-- 字符集：CREATE DATABASE ... DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
-- =============================================================================
