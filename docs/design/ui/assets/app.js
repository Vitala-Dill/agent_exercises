/* 辰光 Agent · RBAC 原型通用脚本 */

const CG = (() => {
  const ROLE_KEY = 'cg_demo_role';
  const META = CG_DATA.ROLE_META;
  const ROLES = ['admin', 'operator', 'viewer'];

  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.6"/><rect x="14" y="3" width="7" height="5" rx="1.6"/><rect x="14" y="12" width="7" height="9" rx="1.6"/><rect x="3" y="16" width="7" height="5" rx="1.6"/>',
    bot: '<rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/><path d="M9 17h6"/>',
    brain: '<path d="M9.5 4A3.5 3.5 0 0 0 6 7.5c0 .4.1.8.2 1.2A3.5 3.5 0 0 0 4 12a3.5 3.5 0 0 0 2.2 3.3c-.1.4-.2.8-.2 1.2A3.5 3.5 0 0 0 9.5 20c1 0 1.9-.4 2.5-1V5c-.6-.6-1.5-1-2.5-1Z"/><path d="M14.5 4A3.5 3.5 0 0 1 18 7.5c0 .4-.1.8-.2 1.2A3.5 3.5 0 0 1 20 12a3.5 3.5 0 0 1-2.2 3.3c.1.4.2.8.2 1.2a3.5 3.5 0 0 1-3.5 3.5c-1 0-1.9-.4-2.5-1V5c.6-.6 1.5-1 2.5-1Z"/>',
    server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
    shield: '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    key: '<circle cx="7.5" cy="16.5" r="4.5"/><path d="M21 2 10.6 12.4"/><path d="m15.5 7.5 3 3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 15H6L5 6"/><path d="M10 11v6M14 11v6"/>',
    play: '<path d="m8 5 11 7-11 7Z"/>',
    pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
    refresh: '<path d="M20 11A8 8 0 0 0 6.3 6.3L4 8.6"/><path d="M4 4v4.6h4.6"/><path d="M4 13a8 8 0 0 0 13.7 4.7L20 15.4"/><path d="M20 20v-4.6h-4.6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronRight: '<path d="m9 6 6 6-6 6"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<path d="M12 3 2 21h20L12 3Z"/><path d="M12 10v5M12 18h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="m5.6 5.6 2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
    arrowRight: '<path d="M4 12h16"/><path d="m14 6 6 6-6 6"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
    eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.6"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
  };

  function icon(name, cls = '') {
    return `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  }

  function sunMark(cls = '') {
    return `<svg class="sunmark ${cls}" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="18" r="7" fill="currentColor" opacity=".92"/>
      <path d="M16 4v3M6.6 8.6l2.1 2.1M25.4 8.6l-2.1 2.1M2 18h3M27 18h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M7 27.5c2.6-1.4 5.6-2.1 9-2.1s6.4.7 9 2.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>
    </svg>`;
  }

  function roleFromUrlOrStore() {
    let role = null;
    try {
      const q = new URLSearchParams(location.search).get('role');
      if (q && ROLES.includes(q)) {
        role = q;
        localStorage.setItem(ROLE_KEY, q);
      }
    } catch (e) { /* file:// 下 localStorage 可能不可用 */ }
    if (!role) {
      try { role = localStorage.getItem(ROLE_KEY); } catch (e) { role = null; }
    }
    return ROLES.includes(role) ? role : 'admin';
  }

  let currentRole = roleFromUrlOrStore();

  function can(code) {
    if (currentRole === 'admin') return true;
    return CG_DATA.ROLE_PERMISSIONS[currentRole].includes(code);
  }

  function canAny(codes) {
    return codes.split(',').some(c => c.trim() && can(c.trim()));
  }

  function roleMeta(role = currentRole) {
    return META[role];
  }

  function seededUsers() {
    let rows;
    try {
      const raw = localStorage.getItem('cg_demo_users');
      rows = raw ? JSON.parse(raw) : null;
    } catch (e) { rows = null; }
    if (!Array.isArray(rows) || !rows.length) rows = CG_DATA.USERS.map(u => ({ ...u }));
    return rows;
  }

  function saveUsers(rows) {
    try { localStorage.setItem('cg_demo_users', JSON.stringify(rows)); } catch (e) { /* noop */ }
  }

  function resetUsers() {
    try { localStorage.removeItem('cg_demo_users'); } catch (e) { /* noop */ }
  }

  const PAGES = {
    index: { file: 'index.html', label: '工作台', icon: 'dashboard', group: '平台功能' },
    agents: { file: 'agents.html', label: 'Agent 管理', icon: 'bot', group: '平台功能', perm: 'agent:list' },
    models: { file: 'models.html', label: '模型管理', icon: 'brain', group: '平台功能', perm: 'model:list' },
    providers: { file: 'providers.html', label: '供应商管理', icon: 'server', group: '平台功能', perm: 'provider:list' },
    users: { file: 'users.html', label: '用户管理', icon: 'users', group: '系统管理', perm: 'user:list' },
    roles: { file: 'roles.html', label: '角色管理', icon: 'shield', group: '系统管理', perm: 'role:list' },
    permissions: { file: 'permissions.html', label: '权限管理', icon: 'key', group: '系统管理', perm: 'permission:list' },
    me: { file: 'me.html', label: '我的账户', icon: 'user', group: '' }
  };

  function menuGroups() {
    const groups = [];
    ['平台功能', '系统管理'].forEach(g => {
      const items = Object.entries(PAGES).filter(([, p]) => p.group === g);
      if (items.length) groups.push({ name: g, items });
    });
    return groups;
  }

  function sidebarHTML(page) {
    const groups = menuGroups().map(g => {
      const links = g.items.filter(([, p]) => !p.perm || can(p.perm)).map(([key, p]) => {
        const active = key === page;
        return `<a class="nav-link${active ? ' is-active' : ''}" href="${p.file}"${active ? ' aria-current="page"' : ''}>
          ${icon(p.icon)}
          <span>${p.label}</span>
          ${active ? '<i class="nav-spark" aria-hidden="true"></i>' : ''}
        </a>`;
      }).join('');
      if (!links) return '';
      return `<div class="nav-group"><p class="nav-group-title">${g.name}</p>${links}</div>`;
    }).join('');

    const m = roleMeta();
    return `
      <div class="brand">
        <a class="brand-link" href="index.html" aria-label="辰光 Agent 首页">
          <span class="brand-mark">${sunMark()}</span>
          <span class="brand-text">
            <span class="brand-name">辰光</span>
            <span class="brand-sub">Agent 平台</span>
          </span>
        </a>
      </div>
      <nav class="side-nav" aria-label="主导航">${groups}</nav>
      <div class="side-foot">
        <a class="scope-mini" href="me.html">
          <span class="role-seal" style="--role:${m.color};--role-soft:${m.soft}">${m.seal}</span>
          <span class="scope-mini-text">
            <span class="scope-mini-role">${m.name}</span>
            <span class="scope-mini-sub">${CG_DATA.ROLE_PERMISSIONS[currentRole].length} 项权限 · 查看明细</span>
          </span>
          ${icon('arrowRight', 'scope-mini-arrow')}
        </a>
        <p class="side-foot-note">原型演示 · 数据为模拟内容</p>
      </div>`;
  }

  function accountMenuHTML() {
    const m = roleMeta();
    const user = (() => {
      const rows = seededUsers();
      return rows.find(u => u.username === m.login.username) || rows[0];
    })();
    return `
      <div class="account">
        <button class="account-trigger" id="accountTrigger" aria-haspopup="true" aria-expanded="false">
          <span class="avatar" style="--role:${m.color};--role-soft:${m.soft}">${m.seal}</span>
          <span class="account-id"><strong>${user.display}</strong><small>${m.name}</small></span>
          ${icon('chevronDown', 'account-caret')}
        </button>
        <div class="account-menu" id="accountMenu" hidden>
          <p class="account-menu-head">${user.email}</p>
          <a class="menu-item" href="me.html">${icon('user')}<span>我的身份与权限</span></a>
          <a class="menu-item" href="me.html">${icon('shield')}<span>账户设置</span></a>
          <a class="menu-item danger" href="login.html">${icon('logout')}<span>退出登录</span></a>
        </div>
      </div>`;
  }

  function topbarHTML(page) {
    const p = PAGES[page] || PAGES.index;
    const crumbs = page === 'index'
      ? '<span class="crumb-current">工作台</span>'
      : `<a class="crumb-home" href="index.html" aria-label="首页">${icon('home')}</a><span class="crumb-sep">/</span><span class="crumb-current">${p.label}</span>`;

    const switchButtons = ROLES.map(r => {
      const m = META[r];
      return `<button class="role-opt${r === currentRole ? ' is-on' : ''}" data-role-opt="${r}" style="--role:${m.color};--role-soft:${m.soft}" aria-pressed="${r === currentRole}">
        <span class="role-dot"></span>${m.name}
      </button>`;
    }).join('');

    return `
      <div class="topbar-left">
        <button class="menu-btn" id="menuBtn" aria-label="打开导航">${icon('menu')}</button>
        <div class="crumbs">${crumbs}</div>
      </div>
      <div class="topbar-right">
        <div class="role-switch" role="group" aria-label="演示身份切换">
          <span class="role-switch-label">演示身份</span>
          ${switchButtons}
        </div>
        <label class="role-select-wrap" for="roleSelect">
          <span class="sr-only">演示身份</span>
          <select class="role-select" id="roleSelect" aria-label="切换演示身份">
            ${ROLES.map(r => `<option value="${r}" ${r === currentRole ? 'selected' : ''}>${META[r].name}</option>`).join('')}
          </select>
        </label>
        ${accountMenuHTML()}
      </div>`;
  }

  function scopeRibbon() {
    if (currentRole === 'admin') return '';
    return currentRole === 'operator'
      ? `<div class="scope-ribbon" style="--role:${META.operator.color};--role-soft:${META.operator.soft}">${icon('lock')}<span><strong>运营人员</strong> · 业务模块可读写，系统管理只读；身份设置等敏感操作已隐藏。</span></div>`
      : `<div class="scope-ribbon" style="--role:${META.viewer.color};--role-soft:${META.viewer.soft}">${icon('eye')}<span><strong>只读用户</strong> · 所有写操作已隐藏；直接调用写接口将被后端以 403 拒绝。</span></div>`;
  }

  function applyPermissions() {
    document.querySelectorAll('[data-perm]').forEach(el => {
      if (!canAny(el.getAttribute('data-perm'))) {
        if (el.getAttribute('data-perm-mode') === 'disable') {
          el.classList.add('is-disabled');
          el.setAttribute('aria-disabled', 'true');
          el.setAttribute('title', '当前身份无此权限');
        } else {
          el.remove();
        }
      }
    });
    document.querySelectorAll('[data-role-only]').forEach(el => {
      const roles = el.getAttribute('data-role-only').split(',');
      if (!roles.includes(currentRole)) el.remove();
    });
  }

  function setRole(role) {
    if (!ROLES.includes(role)) return;
    currentRole = role;
    try { localStorage.setItem(ROLE_KEY, role); } catch (e) { /* noop */ }
    const url = new URL(location.href);
    url.searchParams.set('role', role);
    url.searchParams.delete('dialog');
    location.href = url.toString();
  }

  function preserveRoleOnLinks() {
    document.querySelectorAll('a[href]').forEach(a => {
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:')) return;
      if (!href.includes('.html') || href.startsWith('login.html')) return;
      try {
        const url = new URL(href, location.href);
        url.searchParams.set('role', currentRole);
        a.setAttribute('href', url.pathname.split('/').pop() + url.search);
      } catch (e) { /* noop */ }
    });
  }

  function toast(message, kind = 'info') {
    let box = document.getElementById('toastBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'toastBox';
      box.className = 'toast-box';
      box.setAttribute('aria-live', 'polite');
      box.setAttribute('aria-atomic', 'false');
      document.body.appendChild(box);
    }
    const el = document.createElement('div');
    el.className = `toast toast-${kind}`;
    const ic = kind === 'success' ? 'check' : kind === 'error' ? 'alert' : kind === 'warn' ? 'alert' : 'info';
    el.innerHTML = `${icon(ic)}<span>${message}</span>`;
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    setTimeout(() => {
      el.classList.remove('is-in');
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  function openDialog(id) {
    const dlg = document.getElementById(id);
    if (!dlg) return;
    dlg.hidden = false;
    dlg.classList.remove('is-closing');
    if (document.documentElement.classList.contains('no-anim')) {
      dlg.classList.add('is-open');
    } else {
      requestAnimationFrame(() => dlg.classList.add('is-open'));
    }
    let focusable = dlg.querySelector('[data-autofocus], input:not([type="radio"]), select, textarea');
    if (!focusable) {
      const card = dlg.querySelector('.dialog-card');
      if (card) { card.setAttribute('tabindex', '-1'); focusable = card; }
    }
    if (focusable) setTimeout(() => focusable.focus(), 120);
    document.body.classList.add('dialog-open');
  }

  function closeDialog(id) {
    const dlg = document.getElementById(id);
    if (!dlg) return;
    dlg.classList.remove('is-open');
    dlg.classList.add('is-closing');
    setTimeout(() => {
      dlg.hidden = true;
      dlg.classList.remove('is-closing');
      if (!document.querySelector('.dialog.is-open')) document.body.classList.remove('dialog-open');
    }, 160);
  }

  function initDialogs() {
    document.addEventListener('click', e => {
      const opener = e.target.closest('[data-dialog-open]');
      if (opener) { openDialog(opener.getAttribute('data-dialog-open')); }
      const closer = e.target.closest('[data-dialog-close]');
      if (closer) {
        const dlg = closer.closest('.dialog');
        if (dlg) closeDialog(dlg.id);
      }
    });
    document.querySelectorAll('.dialog').forEach(dlg => {
      dlg.addEventListener('click', e => {
        if (e.target === dlg) closeDialog(dlg.id);
      });
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        const open = document.querySelector('.dialog.is-open');
        if (open) closeDialog(open.id);
      }
    });
  }

  function initAccountMenu() {
    const trigger = document.getElementById('accountTrigger');
    const menu = document.getElementById('accountMenu');
    if (!trigger || !menu) return;
    trigger.addEventListener('click', e => {
      e.stopPropagation();
      const open = menu.hidden;
      menu.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', () => {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
    });
    menu.addEventListener('click', e => e.stopPropagation());
  }

  function initMobileMenu() {
    const btn = document.getElementById('menuBtn');
    const side = document.getElementById('sidebar');
    if (!btn || !side) return;
    const scrim = document.createElement('div');
    scrim.className = 'side-scrim';
    document.body.appendChild(scrim);
    const close = () => document.body.classList.remove('sidebar-open');
    btn.addEventListener('click', () => document.body.classList.toggle('sidebar-open'));
    scrim.addEventListener('click', close);
    side.addEventListener('click', e => { if (e.target.closest('a')) close(); });
  }

  function initRoleSwitch() {
    document.querySelectorAll('[data-role-opt]').forEach(btn => {
      btn.addEventListener('click', () => {
        const role = btn.getAttribute('data-role-opt');
        if (role === currentRole) return;
        toast(`已切换为${META[role].name}，界面权限同步刷新`, 'success');
        setTimeout(() => setRole(role), 220);
      });
    });
    const select = document.getElementById('roleSelect');
    if (select) {
      select.addEventListener('change', () => {
        const role = select.value;
        if (role === currentRole) return;
        toast(`已切换为${META[role].name}，界面权限同步刷新`, 'success');
        setTimeout(() => setRole(role), 220);
      });
    }
  }

  function guardState() {
    const need = document.body.getAttribute('data-require');
    if (!need || canAny(need)) return true;
    document.body.classList.add('is-guarded');
    const main = document.getElementById('main');
    if (!main) return false;
    const m = roleMeta();
    const stay = new URLSearchParams(location.search).get('guard') === 'stay';
    const box = document.createElement('div');
    box.className = 'guard';
    box.innerHTML = `
      <div class="guard-card">
        <div class="guard-icon">${icon('lock')}</div>
        <p class="guard-code">403 · 无权限执行该操作</p>
        <h2>当前身份无法访问此页面</h2>
        <p class="guard-desc">「${PAGES[document.body.dataset.page]?.label || '该页面'}」需要权限点 <code>${need}</code>。当前身份为 <strong>${m.name}</strong>，可在右上角切换演示身份，或返回工作台。</p>
        <div class="guard-actions">
          <a class="btn btn-primary" href="index.html">返回工作台</a>
          ${stay ? '' : '<span class="guard-count" id="guardCount">8 秒后自动返回…</span>'}
        </div>
        <p class="guard-foot">前端隐藏只是体验层，后端接口会独立校验并返回统一业务码 403。</p>
      </div>`;
    main.appendChild(box);
    if (!stay) {
      let left = 8;
      const el = box.querySelector('#guardCount');
      const timer = setInterval(() => {
        left -= 1;
        if (el) el.textContent = `${left} 秒后自动返回…`;
        if (left <= 0) { clearInterval(timer); location.href = 'index.html'; }
      }, 1000);
    }
    return false;
  }

  function init() {
    const page = document.body.dataset.page || 'index';
    if (new URLSearchParams(location.search).has('snap')) {
      document.documentElement.classList.add('no-anim');
    }
    document.documentElement.setAttribute('data-role', currentRole);
    const side = document.getElementById('sidebar');
    const top = document.getElementById('topbar');
    if (side) side.innerHTML = sidebarHTML(page);
    if (top) top.innerHTML = topbarHTML(page);
    applyPermissions();
    initRoleSwitch();
    initMobileMenu();
    preserveRoleOnLinks();
    if (document.querySelector('.account-trigger')) initAccountMenu();
    initDialogs();
    guardState();
  }

  function fmt(n) {
    return Number(n).toLocaleString('zh-CN');
  }

  function timeGreeting() {
    const h = new Date().getHours();
    if (h < 6) return '凌晨好';
    if (h < 12) return '早上好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  }

  function todayLabel() {
    const d = new Date();
    return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
  }

  function roleName(role = currentRole) {
    return META[role].name;
  }

  function roleSealHTML(role, extra = '') {
    const m = META[role];
    return `<span class="role-seal ${extra}" style="--role:${m.color};--role-soft:${m.soft}">${m.seal}</span>`;
  }

  function roleTagHTML(role, withCount = false) {
    const m = META[role];
    const count = withCount ? `<span class="role-tag-count">${CG_DATA.ROLE_PERMISSIONS[role].length}</span>` : '';
    return `<span class="role-tag" style="--role:${m.color};--role-soft:${m.soft};--role-line:${m.line}">${roleSealHTML(role, 'role-seal-sm')}${m.name}${count}</span>`;
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    role: () => currentRole,
    can, canAny, setRole, roleMeta, roleName,
    seededUsers, saveUsers, resetUsers, fmt, icon, sunMark,
    toast, openDialog, closeDialog, scopeRibbon,
    roleSealHTML, roleTagHTML, timeGreeting, todayLabel
  };
})();
