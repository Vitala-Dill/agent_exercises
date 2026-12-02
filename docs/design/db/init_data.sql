-- =============================================================================
-- 辰光Agent平台 — 初始化数据脚本（SQLite / MVP）
-- 依赖：script.sql 已执行（表结构已创建）
-- 特性：幂等 —— 重复执行不会产生重复角色、权限、关联或演示数据
-- 内容：
--   1. 三个固定角色（admin / operator / viewer）
--   2. 38 个显式权限点（无通配符）
--   3. 角色-权限关联（admin=38，operator=29，viewer=8，共 75 条）
--   4. 引导账号 admin / 123456（is_superuser=1，关联 admin 角色）
--   5. 演示业务数据（供应商、模型、Prompt、知识库、工具、Agent）
-- =============================================================================

PRAGMA foreign_keys = ON;

-- -----------------------------------------------------------------------------
-- 1. 角色（固定三个，不开放自定义）
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO roles (code, name, description) VALUES
    ('admin',    '管理员',   '平台管理者，拥有全部功能与系统管理写权限'),
    ('operator', '运营人员', '业务模块读写，系统管理只读'),
    ('viewer',   '只读用户', '业务模块只读，系统管理只读');

-- -----------------------------------------------------------------------------
-- 2. 权限点目录（38 条）
-- -----------------------------------------------------------------------------
-- 2.1 系统管理（7）
INSERT OR IGNORE INTO permissions (code, name, description) VALUES
    ('user:list',        '查看用户',   '用户列表、详情、用户角色查询'),
    ('user:create',      '创建用户',   '新建用户并指定身份'),
    ('user:update',      '修改用户',   '修改用户基础信息（本期预留）'),
    ('user:delete',      '删除用户',   '删除用户'),
    ('user:assign_role', '设置身份',   '修改用户身份'),
    ('role:list',        '查看角色',   '查看三种身份及其权限'),
    ('permission:list',  '查看权限',   '查看权限点目录');

-- 2.2 Agent（6）
INSERT OR IGNORE INTO permissions (code, name, description) VALUES
    ('agent:list',    '查看 Agent',  'Agent 列表与详情'),
    ('agent:create',  '创建 Agent',  '新建 Agent'),
    ('agent:update',  '编辑 Agent',  '修改 Agent 配置'),
    ('agent:delete',  '删除 Agent',  '删除 Agent'),
    ('agent:publish', '发布 Agent',  '发布、回滚版本'),
    ('agent:operate', '启停 Agent',  '启动 / 停止');

-- 2.3 Prompt（5）
INSERT OR IGNORE INTO permissions (code, name, description) VALUES
    ('prompt:list',    '查看 Prompt', 'Prompt 列表与详情'),
    ('prompt:create',  '创建 Prompt', '新建 Prompt'),
    ('prompt:update',  '编辑 Prompt', '修改 Prompt'),
    ('prompt:delete',  '删除 Prompt', '删除 Prompt'),
    ('prompt:publish', '发布 Prompt', '发布、回滚版本');

-- 2.4 知识库（6）
INSERT OR IGNORE INTO permissions (code, name, description) VALUES
    ('knowledge:list',            '查看知识库', '知识库、文档、分段查询'),
    ('knowledge:create',          '创建知识库', '新建知识库'),
    ('knowledge:update',          '编辑知识库', '修改知识库与检索配置'),
    ('knowledge:delete',          '删除知识库', '删除知识库 / 文档 / 分段'),
    ('knowledge:upload',          '上传文档',   '上传文档、重试处理'),
    ('knowledge:retrieval_test',  '检索测试',   '执行知识库检索测试');

-- 2.5 工具（5）
INSERT OR IGNORE INTO permissions (code, name, description) VALUES
    ('tool:list',   '查看工具', '工具列表与详情'),
    ('tool:create', '注册工具', '新建工具'),
    ('tool:update', '编辑工具', '修改工具、启用 / 禁用'),
    ('tool:delete', '删除工具', '删除工具'),
    ('tool:test',   '测试工具', '执行工具测试');

-- 2.6 模型（4）
INSERT OR IGNORE INTO permissions (code, name, description) VALUES
    ('model:list',   '查看模型', '模型列表与详情'),
    ('model:create', '添加模型', '新建模型'),
    ('model:update', '编辑模型', '修改模型'),
    ('model:delete', '删除模型', '删除模型');

-- 2.7 供应商（5，仅管理员可用，涉及 API Key）
INSERT OR IGNORE INTO permissions (code, name, description) VALUES
    ('provider:list',   '查看供应商', '供应商列表与详情'),
    ('provider:create', '创建供应商', '新建供应商'),
    ('provider:update', '编辑供应商', '修改供应商'),
    ('provider:delete', '删除供应商', '删除供应商'),
    ('provider:test',   '测试连接',   '测试供应商连通性');

-- -----------------------------------------------------------------------------
-- 3. 角色-权限关联（PRD 7.4 / 12.1）
-- -----------------------------------------------------------------------------

-- 3.1 admin：全部 38 个权限点
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p
WHERE r.code = 'admin';

-- 3.2 operator：29 = 全部 - provider:*（5） - 用户写权限（4）
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p
WHERE r.code = 'operator'
  AND p.code NOT LIKE 'provider:%'
  AND p.code NOT IN ('user:create', 'user:update', 'user:delete', 'user:assign_role');

-- 3.3 viewer：8 个只读权限点
INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p
WHERE r.code = 'viewer'
  AND p.code IN (
      'agent:list', 'prompt:list', 'knowledge:list', 'tool:list', 'model:list',
      'user:list', 'role:list', 'permission:list'
  );

-- -----------------------------------------------------------------------------
-- 4. 引导账号 admin / 123456
--    bcrypt 哈希由 src/utils/password_utils.py:hash_password 生成
--    is_superuser=1 作为紧急兜底，不可通过接口授予/撤销
-- -----------------------------------------------------------------------------
INSERT OR IGNORE INTO users (username, email, hashed_password, is_active, is_superuser)
VALUES (
    'admin',
    'admin@example.com',
    '$2b$12$j4/JNJnZ/W5tZEv8qRQfEeDNk1ryEulT7WWPkwDPb08lLvBSFgHUO',
    1,
    1
);

INSERT OR IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u
JOIN roles r
WHERE u.username = 'admin' AND r.code = 'admin';

-- =============================================================================
-- 5. 演示业务数据（首次初始化写入；已有数据时整段跳过）
-- =============================================================================

-- 5.1 模型供应商
INSERT INTO model_providers (name, type, status, endpoint, api_key, description)
SELECT 'OpenAI', 'openai', 'connected', 'https://api.openai.com/v1',
       'sk-demo-openai-key', 'OpenAI 官方 API，支持 GPT-4o 等模型'
WHERE NOT EXISTS (SELECT 1 FROM model_providers);
INSERT INTO model_providers (name, type, status, endpoint, api_key, description)
SELECT 'Anthropic', 'anthropic', 'connected', 'https://api.anthropic.com',
       'sk-ant-demo-key', 'Anthropic Claude 系列模型'
WHERE NOT EXISTS (SELECT 1 FROM model_providers WHERE name = 'Anthropic');
INSERT INTO model_providers (name, type, status, endpoint, api_key, description)
SELECT '阿里云通义千问', 'aliyun', 'connected', 'https://dashscope.aliyuncs.com/compatible-mode/v1',
       'sk-demo-aliyun-key', '阿里云通义千问大模型服务'
WHERE NOT EXISTS (SELECT 1 FROM model_providers WHERE name = '阿里云通义千问');
INSERT INTO model_providers (name, type, status, endpoint, api_key, description)
SELECT '智谱AI', 'custom', 'connected', 'https://open.bigmodel.cn/api/paas/v4',
       'sk-demo-zhipu-key', '智谱 AI GLM 系列模型'
WHERE NOT EXISTS (SELECT 1 FROM model_providers WHERE name = '智谱AI');
INSERT INTO model_providers (name, type, status, endpoint, api_key, description)
SELECT 'DeepSeek', 'custom', 'connected', 'https://api.deepseek.com',
       'sk-demo-deepseek-key', '深度求索 DeepSeek 大模型'
WHERE NOT EXISTS (SELECT 1 FROM model_providers WHERE name = 'DeepSeek');

-- 5.2 模型
INSERT INTO models (name, model_id, provider_id, capabilities, context_length,
                    input_price, output_price, currency, is_default, description)
SELECT 'GPT-4o', 'gpt-4o', (SELECT id FROM model_providers WHERE name = 'OpenAI'),
       'function_call,vision,streaming', 128000, 5.0, 15.0, 'USD', 1,
       'OpenAI 旗舰多模态模型，支持视觉与工具调用'
WHERE NOT EXISTS (SELECT 1 FROM models WHERE model_id = 'gpt-4o');

INSERT INTO models (name, model_id, provider_id, capabilities, context_length,
                    input_price, output_price, currency, is_default, description)
SELECT 'GPT-4o Mini', 'gpt-4o-mini', (SELECT id FROM model_providers WHERE name = 'OpenAI'),
       'function_call,streaming', 128000, 0.15, 0.6, 'USD', 0,
       '轻量高效，适合日常对话与简单任务'
WHERE NOT EXISTS (SELECT 1 FROM models WHERE model_id = 'gpt-4o-mini');

INSERT INTO models (name, model_id, provider_id, capabilities, context_length,
                    input_price, output_price, currency, is_default, description)
SELECT 'Claude 3.5 Sonnet', 'claude-3-5-sonnet-20241022',
       (SELECT id FROM model_providers WHERE name = 'Anthropic'),
       'function_call,streaming', 200000, 3.0, 15.0, 'USD', 0,
       'Anthropic 新一代主力模型，长上下文表现优秀'
WHERE NOT EXISTS (SELECT 1 FROM models WHERE model_id = 'claude-3-5-sonnet-20241022');

INSERT INTO models (name, model_id, provider_id, capabilities, context_length,
                    input_price, output_price, currency, is_default, description)
SELECT 'Claude 3.5 Haiku', 'claude-3-5-haiku-20241022',
       (SELECT id FROM model_providers WHERE name = 'Anthropic'),
       'streaming', 200000, 0.8, 4.0, 'USD', 0, 'Anthropic 轻量快速模型'
WHERE NOT EXISTS (SELECT 1 FROM models WHERE model_id = 'claude-3-5-haiku-20241022');

INSERT INTO models (name, model_id, provider_id, capabilities, context_length,
                    input_price, output_price, currency, is_default, description)
SELECT '通义千问 Qwen-Max', 'qwen-max', (SELECT id FROM model_providers WHERE name = '阿里云通义千问'),
       'function_call,streaming', 32000, 0.8, 2.0, 'USD', 0, '阿里云旗舰推理模型'
WHERE NOT EXISTS (SELECT 1 FROM models WHERE model_id = 'qwen-max');

INSERT INTO models (name, model_id, provider_id, capabilities, context_length,
                    input_price, output_price, currency, is_default, description)
SELECT '通义千问 Qwen-Plus', 'qwen-plus', (SELECT id FROM model_providers WHERE name = '阿里云通义千问'),
       'function_call,streaming', 128000, 0.28, 0.92, 'USD', 0, '通义千问高性价比模型'
WHERE NOT EXISTS (SELECT 1 FROM models WHERE model_id = 'qwen-plus');

INSERT INTO models (name, model_id, provider_id, capabilities, context_length,
                    input_price, output_price, currency, is_default, description)
SELECT '智谱 GLM-4', 'glm-4', (SELECT id FROM model_providers WHERE name = '智谱AI'),
       'function_call,streaming', 128000, 1.0, 1.0, 'USD', 0, '智谱 AI 通用大模型'
WHERE NOT EXISTS (SELECT 1 FROM models WHERE model_id = 'glm-4');

INSERT INTO models (name, model_id, provider_id, capabilities, context_length,
                    input_price, output_price, currency, is_default, description)
SELECT '智谱 GLM-4-Flash', 'glm-4-flash', (SELECT id FROM model_providers WHERE name = '智谱AI'),
       'streaming', 128000, 0.05, 0.05, 'USD', 0, '智谱免费轻量模型'
WHERE NOT EXISTS (SELECT 1 FROM models WHERE model_id = 'glm-4-flash');

INSERT INTO models (name, model_id, provider_id, capabilities, context_length,
                    input_price, output_price, currency, is_default, description)
SELECT 'DeepSeek Chat', 'deepseek-chat', (SELECT id FROM model_providers WHERE name = 'DeepSeek'),
       'function_call,streaming', 64000, 0.05, 0.28, 'USD', 0, 'DeepSeek 通用对话模型'
WHERE NOT EXISTS (SELECT 1 FROM models WHERE model_id = 'deepseek-chat');

INSERT INTO models (name, model_id, provider_id, capabilities, context_length,
                    input_price, output_price, currency, is_default, description)
SELECT 'DeepSeek Coder', 'deepseek-coder', (SELECT id FROM model_providers WHERE name = 'DeepSeek'),
       'function_call,streaming', 128000, 0.14, 0.28, 'USD', 0, 'DeepSeek 代码生成专用模型'
WHERE NOT EXISTS (SELECT 1 FROM models WHERE model_id = 'deepseek-coder');

-- 5.3 Prompt 模板
INSERT INTO prompts (name, description, category, tags, content, variables,
                     version, status, created_by)
SELECT '智能客服助手', '通用智能客服系统提示词', 'customer_service',
       '["客服","问答","通用"]',
       '你是一位专业、耐心的智能客服助手。请始终礼貌友好；不确定时如实告知并建议联系人工客服；优先使用知识库信息，不要编造事实；回复简洁。用户问题：{{question}}',
       '[{"name":"question","description":"用户提出的问题","type":"string"}]',
       'v1.0', 'published', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM prompts);

INSERT INTO prompts (name, description, category, tags, content, variables,
                     version, status, created_by)
SELECT '代码审查专家', '对代码进行专业审查并给出改进建议', 'development',
       '["代码","审查","开发"]',
       '你是一位资深代码审查专家。请从正确性、性能、安全性、可读性四个维度审查以下代码，并给出具体改进建议。语言：{{language}}。代码：{{code}}',
       '[{"name":"language","description":"编程语言","type":"string"},{"name":"code","description":"待审查的代码","type":"text"}]',
       'v1.0', 'published', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM prompts WHERE name = '代码审查专家');

INSERT INTO prompts (name, description, category, tags, content, variables,
                     version, status, created_by)
SELECT '文案润色助手', '润色和优化中文文案', 'writing',
       '["文案","润色","中文"]',
       '你是一位资深中文文案编辑。请在保持原意不变的前提下润色以下文案，使语言更流畅专业、突出核心卖点，并控制在 {{max_length}} 字以内。原文：{{text}}',
       '[{"name":"text","description":"原始文案","type":"text"},{"name":"max_length","description":"最大字数","type":"number"}]',
       'v1.0', 'published', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM prompts WHERE name = '文案润色助手');

INSERT INTO prompts (name, description, category, tags, content, variables,
                     version, status, created_by)
SELECT '多语言翻译', '将文本翻译为指定语言', 'translation',
       '["翻译","多语言"]',
       '你是一位专业翻译。请将以下文本翻译为 {{target_language}}，要求准确传达原意、符合目标语言表达习惯、保留专业术语。原文：{{text}}',
       '[{"name":"target_language","description":"目标语言","type":"string"},{"name":"text","description":"待翻译文本","type":"text"}]',
       'v1.0', 'draft', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM prompts WHERE name = '多语言翻译');

-- Prompt 初始版本快照
INSERT INTO prompt_versions (prompt_id, version, content, changelog, is_current, published_by, published_at)
SELECT id, 'v1.0', content, '初始版本', 1, 'admin', datetime('now')
FROM prompts WHERE name = '智能客服助手'
  AND NOT EXISTS (SELECT 1 FROM prompt_versions v WHERE v.prompt_id = prompts.id AND v.version = 'v1.0');

INSERT INTO prompt_versions (prompt_id, version, content, changelog, is_current, published_by, published_at)
SELECT id, 'v1.0', content, '初始版本', 1, 'admin', datetime('now')
FROM prompts WHERE name = '代码审查专家'
  AND NOT EXISTS (SELECT 1 FROM prompt_versions v WHERE v.prompt_id = prompts.id AND v.version = 'v1.0');

INSERT INTO prompt_versions (prompt_id, version, content, changelog, is_current, published_by, published_at)
SELECT id, 'v1.0', content, '初始版本', 1, 'admin', datetime('now')
FROM prompts WHERE name = '文案润色助手'
  AND NOT EXISTS (SELECT 1 FROM prompt_versions v WHERE v.prompt_id = prompts.id AND v.version = 'v1.0');

INSERT INTO prompt_versions (prompt_id, version, content, changelog, is_current, published_by, published_at)
SELECT id, 'v1.0', content, '初始版本', 1, 'admin', datetime('now')
FROM prompts WHERE name = '多语言翻译'
  AND NOT EXISTS (SELECT 1 FROM prompt_versions v WHERE v.prompt_id = prompts.id AND v.version = 'v1.0');

-- 5.4 知识库
INSERT INTO knowledge_bases (name, description, status, document_count, segment_count,
                             embedding_model, chunk_method, chunk_size, chunk_overlap,
                             retrieval_strategy, top_k, similarity_threshold, created_by)
SELECT '产品帮助中心', '产品使用文档、常见问题与操作指南', 'ready', 2, 4,
       'text-embedding-ada-002', 'paragraph', 500, 50, 'hybrid', 5, 0.7, 'admin'
WHERE NOT EXISTS (SELECT 1 FROM knowledge_bases);

INSERT INTO knowledge_bases (name, description, status, document_count, segment_count,
                             embedding_model, chunk_method, chunk_size, chunk_overlap,
                             retrieval_strategy, top_k, similarity_threshold, created_by)
SELECT '公司规章制度', '公司内部制度、考勤、报销等规范文档', 'ready', 1, 2,
       'text-embedding-ada-002', 'fixed', 500, 50, 'vector', 3, 0.75, 'admin'
WHERE NOT EXISTS (SELECT 1 FROM knowledge_bases WHERE name = '公司规章制度');

INSERT INTO knowledge_bases (name, description, status, document_count, segment_count,
                             embedding_model, chunk_method, chunk_size, chunk_overlap,
                             retrieval_strategy, top_k, similarity_threshold, created_by)
SELECT '技术知识库', '研发团队技术文档、架构设计与最佳实践', 'indexing', 1, 2,
       'text-embedding-ada-002', 'sentence', 300, 30, 'hybrid', 5, 0.7, 'admin'
WHERE NOT EXISTS (SELECT 1 FROM knowledge_bases WHERE name = '技术知识库');

-- 5.5 文档
INSERT INTO documents (knowledge_base_id, file_name, file_type, file_size, minio_path,
                       status, segment_count, word_count, uploaded_by, processed_at)
SELECT id, '快速入门指南.md', 'md', '4.2 KB', id || '/快速入门指南.md',
       'completed', 2, 320, 'admin', datetime('now')
FROM knowledge_bases WHERE name = '产品帮助中心'
  AND NOT EXISTS (SELECT 1 FROM documents d WHERE d.file_name = '快速入门指南.md');

INSERT INTO documents (knowledge_base_id, file_name, file_type, file_size, minio_path,
                       status, segment_count, word_count, uploaded_by, processed_at)
SELECT id, '常见问题FAQ.md', 'md', '2.8 KB', id || '/常见问题FAQ.md',
       'completed', 2, 280, 'admin', datetime('now')
FROM knowledge_bases WHERE name = '产品帮助中心'
  AND NOT EXISTS (SELECT 1 FROM documents d WHERE d.file_name = '常见问题FAQ.md');

INSERT INTO documents (knowledge_base_id, file_name, file_type, file_size, minio_path,
                       status, segment_count, word_count, uploaded_by, processed_at)
SELECT id, '员工考勤制度.pdf', 'pdf', '156 KB', id || '/员工考勤制度.pdf',
       'completed', 2, 410, 'admin', datetime('now')
FROM knowledge_bases WHERE name = '公司规章制度'
  AND NOT EXISTS (SELECT 1 FROM documents d WHERE d.file_name = '员工考勤制度.pdf');

INSERT INTO documents (knowledge_base_id, file_name, file_type, file_size, minio_path,
                       status, segment_count, word_count, uploaded_by, processed_at)
SELECT id, '后端架构设计.md', 'md', '6.5 KB', id || '/后端架构设计.md',
       'completed', 2, 580, 'admin', datetime('now')
FROM knowledge_bases WHERE name = '技术知识库'
  AND NOT EXISTS (SELECT 1 FROM documents d WHERE d.file_name = '后端架构设计.md');

-- 5.6 文档分段
INSERT INTO segments (knowledge_base_id, document_id, position, content, word_count, token_count, hit_count)
SELECT d.knowledge_base_id, d.id, 1,
       '辰光Agent平台是一个一站式 AI Agent 管理平台，支持模型管理、Prompt 编排、知识库 RAG、工具调用和 Agent 版本发布。登录后，管理员可在左侧导航栏进入各模块。',
       120, 60, 10
FROM documents d WHERE d.file_name = '快速入门指南.md'
  AND NOT EXISTS (SELECT 1 FROM segments s WHERE s.document_id = d.id AND s.position = 1);

INSERT INTO segments (knowledge_base_id, document_id, position, content, word_count, token_count, hit_count)
SELECT d.knowledge_base_id, d.id, 2,
       '快速创建第一个 Agent：进入「Agent 管理」点击「新建」，填写名称、选择绑定模型和知识库，配置系统提示词后保存即可。发布版本后可在对话测试中体验效果。',
       110, 55, 7
FROM documents d WHERE d.file_name = '快速入门指南.md'
  AND NOT EXISTS (SELECT 1 FROM segments s WHERE s.document_id = d.id AND s.position = 2);

INSERT INTO segments (knowledge_base_id, document_id, position, content, word_count, token_count, hit_count)
SELECT d.knowledge_base_id, d.id, 1,
       '如何重置密码？管理员可在「用户管理」中对指定用户执行重置密码操作，重置后密码为 123456，建议用户首次登录后修改。',
       90, 45, 10
FROM documents d WHERE d.file_name = '常见问题FAQ.md'
  AND NOT EXISTS (SELECT 1 FROM segments s WHERE s.document_id = d.id AND s.position = 1);

INSERT INTO segments (knowledge_base_id, document_id, position, content, word_count, token_count, hit_count)
SELECT d.knowledge_base_id, d.id, 2,
       '知识库支持哪些文件格式？目前支持 TXT、Markdown、PDF、DOCX、HTML、CSV 六种格式，单个文件建议不超过 10MB。',
       90, 45, 7
FROM documents d WHERE d.file_name = '常见问题FAQ.md'
  AND NOT EXISTS (SELECT 1 FROM segments s WHERE s.document_id = d.id AND s.position = 2);

INSERT INTO segments (knowledge_base_id, document_id, position, content, word_count, token_count, hit_count)
SELECT d.knowledge_base_id, d.id, 1,
       '公司实行标准工时制，工作日为周一至周五，上午 9:00 至下午 18:00，午休 12:00-13:30。迟到 30 分钟以内扣半天年假，超过 30 分钟计旷工半天。',
       130, 65, 10
FROM documents d WHERE d.file_name = '员工考勤制度.pdf'
  AND NOT EXISTS (SELECT 1 FROM segments s WHERE s.document_id = d.id AND s.position = 1);

INSERT INTO segments (knowledge_base_id, document_id, position, content, word_count, token_count, hit_count)
SELECT d.knowledge_base_id, d.id, 2,
       '报销流程：员工在 OA 系统提交报销单，附发票原件照片，经部门主管审批后转交财务复核，一般 5 个工作日内到账。单次报销超过 5000 元需总监加签。',
       120, 60, 7
FROM documents d WHERE d.file_name = '员工考勤制度.pdf'
  AND NOT EXISTS (SELECT 1 FROM segments s WHERE s.document_id = d.id AND s.position = 2);

INSERT INTO segments (knowledge_base_id, document_id, position, content, word_count, token_count, hit_count)
SELECT d.knowledge_base_id, d.id, 1,
       '后端采用 FastAPI + SQLAlchemy 2.0 异步架构，按模块划分 model/schema/repository/service/api 五层结构。数据库支持 MySQL 8.4，缓存使用 Redis，对象存储使用 MinIO。',
       120, 60, 10
FROM documents d WHERE d.file_name = '后端架构设计.md'
  AND NOT EXISTS (SELECT 1 FROM segments s WHERE s.document_id = d.id AND s.position = 1);

INSERT INTO segments (knowledge_base_id, document_id, position, content, word_count, token_count, hit_count)
SELECT d.knowledge_base_id, d.id, 2,
       '认证采用 JWT Bearer Token，登录态与验证码存储于 Redis。接口统一返回 ResponseSchema 结构 {code, message, data}，业务异常通过 BizException 抛出。',
       110, 55, 7
FROM documents d WHERE d.file_name = '后端架构设计.md'
  AND NOT EXISTS (SELECT 1 FROM segments s WHERE s.document_id = d.id AND s.position = 2);

-- 5.7 工具
INSERT INTO tools (name, description, type, status, config, function_definition,
                   call_count_7d, success_rate, avg_latency, created_by)
SELECT '天气查询', '查询指定城市的实时天气信息', 'http_api', 'enabled',
       '{"method":"GET","url":"https://api.weather.example.com/current","headers":{"X-API-Key":"demo-key"}}',
       '{"name":"get_weather","description":"查询指定城市的天气","parameters":{"type":"object","properties":{"city":{"type":"string","description":"城市名称，如 北京"}},"required":["city"]}}',
       128, 98.50, 230, 'admin'
WHERE NOT EXISTS (SELECT 1 FROM tools);

INSERT INTO tools (name, description, type, status, config, function_definition,
                   call_count_7d, success_rate, avg_latency, created_by)
SELECT '网络搜索', '调用搜索引擎获取最新信息', 'http_api', 'enabled',
       '{"method":"POST","url":"https://api.search.example.com/v1/search"}',
       '{"name":"web_search","description":"搜索互联网信息","parameters":{"type":"object","properties":{"query":{"type":"string","description":"搜索关键词"},"num":{"type":"integer","description":"返回结果数","default":5}},"required":["query"]}}',
       356, 95.20, 480, 'admin'
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE name = '网络搜索');

INSERT INTO tools (name, description, type, status, config, function_definition,
                   call_count_7d, success_rate, avg_latency, created_by)
SELECT '计算器', '执行数学表达式计算', 'builtin', 'enabled',
       '{"precision":10}',
       '{"name":"calculator","description":"计算数学表达式","parameters":{"type":"object","properties":{"expression":{"type":"string","description":"数学表达式，如 2+3*4"}},"required":["expression"]}}',
       89, 99.80, 12, 'admin'
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE name = '计算器');

INSERT INTO tools (name, description, type, status, config, function_definition,
                   call_count_7d, success_rate, avg_latency, created_by)
SELECT '代码执行器', '在沙箱环境中执行 Python 代码并返回结果', 'builtin', 'disabled',
       '{"timeout":30,"memory_limit":"512M"}',
       '{"name":"run_code","description":"执行 Python 代码","parameters":{"type":"object","properties":{"code":{"type":"string","description":"Python 代码"}},"required":["code"]}}',
       0, 0.00, 0, 'admin'
WHERE NOT EXISTS (SELECT 1 FROM tools WHERE name = '代码执行器');

-- 5.8 Agent
INSERT INTO agents (name, description, type, status, model_id, config,
                    success_rate, call_count_7d, version, created_by)
SELECT '智能客服助手', '基于知识库的智能客服，回答产品使用问题', 'conversation', 'active',
       (SELECT id FROM models WHERE model_id = 'gpt-4o'),
       '{"system_prompt":"你是辰光Agent平台的智能客服助手，请基于知识库回答用户问题。","temperature":0.7,"max_tokens":2048,"knowledge_base":"产品帮助中心"}',
       96.80, 1240, 'v1.2', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM agents);

INSERT INTO agents (name, description, type, status, model_id, config,
                    success_rate, call_count_7d, version, created_by)
SELECT '代码审查助手', '自动审查代码质量并给出改进建议', 'analysis', 'active',
       (SELECT id FROM models WHERE model_id = 'deepseek-coder'),
       '{"system_prompt":"你是资深代码审查专家，从正确性、性能、安全、可读性维度审查代码。","temperature":0.3,"max_tokens":4096}',
       92.30, 568, 'v1.0', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM agents WHERE name = '代码审查助手');

INSERT INTO agents (name, description, type, status, model_id, config,
                    success_rate, call_count_7d, version, created_by)
SELECT '营销文案生成器', '根据产品信息生成营销推广文案', 'creative', 'active',
       (SELECT id FROM models WHERE model_id = 'qwen-plus'),
       '{"system_prompt":"你是资深营销文案编辑，擅长撰写吸引人的产品推广文案。","temperature":0.9,"max_tokens":1500}',
       88.50, 320, 'v1.1', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM agents WHERE name = '营销文案生成器');

INSERT INTO agents (name, description, type, status, model_id, config,
                    success_rate, call_count_7d, version, created_by)
SELECT '数据分析助手', '帮助分析数据并生成可视化报告建议', 'analysis', 'draft',
       (SELECT id FROM models WHERE model_id = 'claude-3-5-sonnet-20241022'),
       '{"system_prompt":"你是数据分析专家，能够解读数据并给出业务洞察。","temperature":0.5,"max_tokens":3000}',
       0.00, 0, 'v0.1', 'admin'
WHERE NOT EXISTS (SELECT 1 FROM agents WHERE name = '数据分析助手');

-- Agent 初始版本快照
INSERT INTO agent_versions (agent_id, version, config, changelog, is_current, published_by, published_at)
SELECT id, version, config, '初始发布版本', 1, 'admin', datetime('now')
FROM agents WHERE name = '智能客服助手'
  AND NOT EXISTS (SELECT 1 FROM agent_versions v WHERE v.agent_id = agents.id AND v.version = agents.version);

INSERT INTO agent_versions (agent_id, version, config, changelog, is_current, published_by, published_at)
SELECT id, version, config, '初始发布版本', 1, 'admin', datetime('now')
FROM agents WHERE name = '代码审查助手'
  AND NOT EXISTS (SELECT 1 FROM agent_versions v WHERE v.agent_id = agents.id AND v.version = agents.version);

INSERT INTO agent_versions (agent_id, version, config, changelog, is_current, published_by, published_at)
SELECT id, version, config, '初始发布版本', 1, 'admin', datetime('now')
FROM agents WHERE name = '营销文案生成器'
  AND NOT EXISTS (SELECT 1 FROM agent_versions v WHERE v.agent_id = agents.id AND v.version = agents.version);

INSERT INTO agent_versions (agent_id, version, config, changelog, is_current, published_by, published_at)
SELECT id, version, config, '初始发布版本', 1, 'admin', datetime('now')
FROM agents WHERE name = '数据分析助手'
  AND NOT EXISTS (SELECT 1 FROM agent_versions v WHERE v.agent_id = agents.id AND v.version = agents.version);

-- =============================================================================
-- 校验查询（可选，执行后应得到：角色 3 / 权限 38 / 关联 75）
-- SELECT COUNT(*) FROM roles;
-- SELECT COUNT(*) FROM permissions;
-- SELECT COUNT(*) FROM role_permissions;
-- =============================================================================
