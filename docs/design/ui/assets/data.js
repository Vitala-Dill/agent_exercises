/* 辰光 Agent · RBAC 原型模拟数据 */

const CG_DATA = (() => {
  const ROLE_META = {
    admin: {
      code: 'admin', name: '管理员', short: '管', seal: '管',
      color: '#4553C6', soft: '#EEF0FC', line: '#D8DCF8',
      desc: '平台全部功能，含系统管理与身份设置',
      login: { username: 'admin', password: '123456', display: '林岚' }
    },
    operator: {
      code: 'operator', name: '运营人员', short: '运', seal: '运',
      color: '#0F7B6C', soft: '#E8F5F1', line: '#CBE9E2',
      desc: '业务模块可读写，系统管理只读',
      login: { username: 'chenyu', password: '123456', display: '陈宇' }
    },
    viewer: {
      code: 'viewer', name: '只读用户', short: '读', seal: '读',
      color: '#5B6478', soft: '#EFF1F6', line: '#DCE1EA',
      desc: '业务模块与系统管理均只读',
      login: { username: 'liuwei', password: '123456', display: '刘伟' }
    }
  };

  const PERMISSION_GROUPS = [
    {
      key: 'system', name: '用户与权限', note: '系统管理基础能力',
      items: [
        { code: 'user:list', name: '查看用户', roles: ['admin', 'operator', 'viewer'], action: '查询用户列表、详情与身份' },
        { code: 'user:create', name: '创建用户', roles: ['admin'], action: '新建用户并指定唯一身份' },
        { code: 'user:update', name: '修改用户', roles: ['admin'], action: '修改用户基础信息（本期预留）' },
        { code: 'user:delete', name: '删除用户', roles: ['admin'], action: '删除用户账号' },
        { code: 'user:assign_role', name: '设置身份', roles: ['admin'], action: '调整用户唯一身份' },
        { code: 'role:list', name: '查看角色', roles: ['admin', 'operator', 'viewer'], action: '查看三种内置身份及其范围' },
        { code: 'permission:list', name: '查看权限', roles: ['admin', 'operator', 'viewer'], action: '查看权限点目录' }
      ]
    },
    {
      key: 'agent', name: 'Agent 管理', note: '智能体全生命周期',
      items: [
        { code: 'agent:list', name: '查看 Agent', roles: ['admin', 'operator', 'viewer'], action: '查看 Agent 与版本列表' },
        { code: 'agent:create', name: '创建 Agent', roles: ['admin', 'operator'], action: '新建智能体' },
        { code: 'agent:update', name: '编辑 Agent', roles: ['admin', 'operator'], action: '修改 Agent 配置' },
        { code: 'agent:delete', name: '删除 Agent', roles: ['admin', 'operator'], action: '删除智能体' },
        { code: 'agent:publish', name: '发布 Agent', roles: ['admin', 'operator'], action: '发布或回滚版本' },
        { code: 'agent:operate', name: '运行控制', roles: ['admin', 'operator'], action: '启动或停止 Agent' }
      ]
    },
    {
      key: 'prompt', name: 'Prompt 管理', note: '提示词工程',
      items: [
        { code: 'prompt:list', name: '查看 Prompt', roles: ['admin', 'operator', 'viewer'], action: '查看 Prompt 与版本' },
        { code: 'prompt:create', name: '创建 Prompt', roles: ['admin', 'operator'], action: '新建提示词' },
        { code: 'prompt:update', name: '编辑 Prompt', roles: ['admin', 'operator'], action: '修改提示词内容' },
        { code: 'prompt:delete', name: '删除 Prompt', roles: ['admin', 'operator'], action: '删除提示词' },
        { code: 'prompt:publish', name: '发布 Prompt', roles: ['admin', 'operator'], action: '发布或回滚版本' }
      ]
    },
    {
      key: 'knowledge', name: '知识库管理', note: '文档与检索',
      items: [
        { code: 'knowledge:list', name: '查看知识库', roles: ['admin', 'operator', 'viewer'], action: '查看知识库、文档与分段' },
        { code: 'knowledge:create', name: '创建知识库', roles: ['admin', 'operator'], action: '新建知识库' },
        { code: 'knowledge:update', name: '编辑知识库', roles: ['admin', 'operator'], action: '修改配置与分段' },
        { code: 'knowledge:delete', name: '删除知识库', roles: ['admin', 'operator'], action: '删除知识库及文档' },
        { code: 'knowledge:upload', name: '上传文档', roles: ['admin', 'operator'], action: '上传文档、重试处理' },
        { code: 'knowledge:retrieval_test', name: '检索测试', roles: ['admin', 'operator'], action: '执行检索效果测试' }
      ]
    },
    {
      key: 'tool', name: '工具管理', note: '工具注册与调用',
      items: [
        { code: 'tool:list', name: '查看工具', roles: ['admin', 'operator', 'viewer'], action: '查看工具与调用日志' },
        { code: 'tool:create', name: '注册工具', roles: ['admin', 'operator'], action: '注册新的工具' },
        { code: 'tool:update', name: '编辑工具', roles: ['admin', 'operator'], action: '修改工具并启停' },
        { code: 'tool:delete', name: '删除工具', roles: ['admin', 'operator'], action: '删除工具' },
        { code: 'tool:test', name: '测试工具', roles: ['admin', 'operator'], action: '执行工具连通性测试' }
      ]
    },
    {
      key: 'model', name: '模型管理', note: '模型接入与价格',
      items: [
        { code: 'model:list', name: '查看模型', roles: ['admin', 'operator', 'viewer'], action: '查看模型清单' },
        { code: 'model:create', name: '添加模型', roles: ['admin', 'operator'], action: '接入新模型' },
        { code: 'model:update', name: '编辑模型', roles: ['admin', 'operator'], action: '修改模型配置' },
        { code: 'model:delete', name: '删除模型', roles: ['admin', 'operator'], action: '移除模型' }
      ]
    },
    {
      key: 'provider', name: '供应商管理', note: '外部供应商与 API Key',
      items: [
        { code: 'provider:list', name: '查看供应商', roles: ['admin'], action: '查看供应商与密钥（脱敏）' },
        { code: 'provider:create', name: '创建供应商', roles: ['admin'], action: '新增外部供应商' },
        { code: 'provider:update', name: '编辑供应商', roles: ['admin'], action: '修改供应商配置' },
        { code: 'provider:delete', name: '删除供应商', roles: ['admin'], action: '删除供应商' },
        { code: 'provider:test', name: '测试连接', roles: ['admin'], action: '测试供应商连通性' }
      ]
    }
  ];

  const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap(g =>
    g.items.map(i => ({ ...i, group: g.key, groupName: g.name }))
  );

  const permsFor = role => ALL_PERMISSIONS.filter(p => p.roles.includes(role)).map(p => p.code);
  const ROLE_PERMISSIONS = {
    admin: permsFor('admin'),
    operator: permsFor('operator'),
    viewer: permsFor('viewer')
  };

  const USERS = [
    { id: 1, username: 'admin', display: '林岚', email: 'linlan@chenguang.ai', role: 'admin', superuser: false, active: true, lastLogin: '今天 09:12', note: '当前登录账号' },
    { id: 2, username: 'root', display: '系统引导', email: 'root@chenguang.ai', role: 'admin', superuser: true, active: true, lastLogin: '昨天 22:40', note: '引导超管，不可删除或降级' },
    { id: 3, username: 'chenyu', display: '陈宇', email: 'chenyu@chenguang.ai', role: 'operator', superuser: false, active: true, lastLogin: '今天 08:47', note: '' },
    { id: 4, username: 'zhaomin', display: '赵敏', email: 'zhaomin@chenguang.ai', role: 'operator', superuser: false, active: true, lastLogin: '昨天 18:05', note: '' },
    { id: 5, username: 'hexi', display: '何夕', email: 'hexi@chenguang.ai', role: 'operator', superuser: false, active: false, lastLogin: '11 月 26 日', note: '' },
    { id: 6, username: 'liuwei', display: '刘伟', email: 'liuwei@chenguang.ai', role: 'viewer', superuser: false, active: true, lastLogin: '今天 08:03', note: '' },
    { id: 7, username: 'sunqi', display: '孙琪', email: 'sunqi@chenguang.ai', role: 'viewer', superuser: false, active: true, lastLogin: '昨天 15:22', note: '' },
    { id: 8, username: 'wangfang', display: '王芳', email: 'wangfang@chenguang.ai', role: 'viewer', superuser: false, active: true, lastLogin: '11 月 29 日', note: '' },
    { id: 9, username: 'zhoujie', display: '周杰', email: 'zhoujie@chenguang.ai', role: 'viewer', superuser: false, active: true, lastLogin: '11 月 28 日', note: '迁移时自动补全只读身份' }
  ];

  const AGENTS = [
    { id: 1, name: '智能客服助手', type: '对话型', model: 'gpt-4o', status: 'active', success: 98.4, calls: 12846, updated: '2 小时前' },
    { id: 2, name: '合同审核助手', type: '工作流型', model: 'claude-sonnet', status: 'active', success: 96.1, calls: 8412, updated: '4 小时前' },
    { id: 3, name: '代码评审机器人', type: 'Agent 型', model: 'deepseek-v3', status: 'active', success: 94.7, calls: 6203, updated: '昨天' },
    { id: 4, name: '数据分析师', type: '工作流型', model: 'qwen2.5-72b', status: 'active', success: 92.8, calls: 4109, updated: '昨天' },
    { id: 5, name: '招聘筛选助手', type: '对话型', model: 'gpt-4o-mini', status: 'draft', success: 0, calls: 0, updated: '3 天前' },
    { id: 6, name: '营销文案生成器', type: '对话型', model: 'glm-4', status: 'active', success: 97.2, calls: 3587, updated: '3 天前' },
    { id: 7, name: '财务报销审核', type: '工作流型', model: 'claude-sonnet', status: 'error', success: 71.3, calls: 1204, updated: '5 天前' },
    { id: 8, name: '知识问答机器人', type: 'Agent 型', model: 'qwen2.5-72b', status: 'active', success: 95.5, calls: 2890, updated: '5 天前' }
  ];

  const MODELS = [
    { id: 1, name: 'gpt-4o', provider: 'OpenAI', type: '对话', context: '128K', input: '¥18.0', output: '¥72.0', status: 'active' },
    { id: 2, name: 'claude-sonnet', provider: 'Anthropic', type: '对话', context: '200K', input: '¥21.0', output: '¥105.0', status: 'active' },
    { id: 3, name: 'qwen2.5-72b', provider: '阿里云百炼', type: '对话', context: '128K', input: '¥4.0', output: '¥12.0', status: 'active' },
    { id: 4, name: 'deepseek-v3', provider: 'DeepSeek', type: '对话', context: '64K', input: '¥2.0', output: '¥8.0', status: 'active' },
    { id: 5, name: 'glm-4', provider: '智谱 AI', type: '对话', context: '128K', input: '¥5.0', output: '¥15.0', status: 'inactive' },
    { id: 6, name: 'embedding-v3', provider: 'OpenAI', type: '向量', context: '8K', input: '¥0.5', output: '—', status: 'active' }
  ];

  const PROVIDERS = [
    { id: 1, name: 'OpenAI', type: 'OpenAI 兼容', endpoint: 'https://api.openai.com/v1', key: 'sk-••••••••3fA9', models: 2, status: 'active', latency: '412ms' },
    { id: 2, name: 'Anthropic', type: '原生 SDK', endpoint: 'https://api.anthropic.com', key: 'sk-ant-••••7c2', models: 1, status: 'active', latency: '538ms' },
    { id: 3, name: '阿里云百炼', type: 'OpenAI 兼容', endpoint: 'https://dashscope.aliyuncs.com', key: 'sk-••••••••b81e', models: 1, status: 'active', latency: '286ms' },
    { id: 4, name: 'DeepSeek', type: 'OpenAI 兼容', endpoint: 'https://api.deepseek.com/v1', key: 'sk-••••••••92dd', models: 1, status: 'active', latency: '364ms' },
    { id: 5, name: '智谱 AI', type: 'OpenAI 兼容', endpoint: 'https://open.bigmodel.cn/api/paas', key: '••••••••.Kx3', models: 1, status: 'inactive', latency: '—' },
    { id: 6, name: '本地 vLLM', type: '私有部署', endpoint: 'http://10.0.4.21:8000/v1', key: '—（内网免密）', models: 0, status: 'active', latency: '76ms' }
  ];

  const TRENDS = [
    { day: '11/26', calls: 8420 }, { day: '11/27', calls: 9310 },
    { day: '11/28', calls: 10180 }, { day: '11/29', calls: 9640 },
    { day: '11/30', calls: 11260 }, { day: '12/01', calls: 11980 },
    { day: '12/02', calls: 12846 }
  ];

  const ALERTS = [
    { level: 'warning', text: '「财务报销审核」成功率低于 80%，请检查知识库索引', time: '12 分钟前' },
    { level: 'info', text: '供应商「智谱 AI」连接已停用，3 个模型不可用', time: '1 小时前' },
    { level: 'warning', text: '本月 Token 用量已达预算的 82%', time: '3 小时前' },
    { level: 'success', text: '知识库「产品手册」重新索引完成，共 128 个分段', time: '昨天 21:40' }
  ];

  const RESOURCES = [
    { name: '向量库存储', used: 12.4, total: 20, unit: 'GB', pct: 62 },
    { name: '本月调用配额', used: 82, total: 100, unit: '万次', pct: 82 },
    { name: '并发通道', used: 38, total: 60, unit: '路', pct: 63 }
  ];

  const CONVERSATIONS = [
    { id: 'c-8842', agent: '智能客服助手', user: '企业微信 · 客户', turns: 8, tokens: 4210, status: 'resolved', time: '10:24' },
    { id: 'c-8841', agent: '合同审核助手', user: '法务部 · 周敏', turns: 12, tokens: 9860, status: 'resolved', time: '10:11' },
    { id: 'c-8839', agent: '代码评审机器人', user: '研发部 · 张涛', turns: 6, tokens: 3120, status: 'resolved', time: '09:58' },
    { id: 'c-8835', agent: '智能客服助手', user: '企业微信 · 客户', turns: 3, tokens: 890, status: 'transferred', time: '09:32' },
    { id: 'c-8830', agent: '数据分析师', user: '运营部 · 林可', turns: 15, tokens: 12400, status: 'resolved', time: '09:05' }
  ];

  const WEEKLY = [
    { day: '周一', value: 62 }, { day: '周二', value: 74 }, { day: '周三', value: 58 },
    { day: '周四', value: 86 }, { day: '周五', value: 92 }, { day: '周六', value: 41 }, { day: '周日', value: 36 }
  ];

  const ROLE_LABELS = { admin: '管理员', operator: '运营人员', viewer: '只读用户' };

  return {
    ROLE_META, PERMISSION_GROUPS, ALL_PERMISSIONS, ROLE_PERMISSIONS, ROLE_LABELS,
    USERS, AGENTS, MODELS, PROVIDERS, TRENDS, ALERTS, RESOURCES, CONVERSATIONS, WEEKLY
  };
})();
