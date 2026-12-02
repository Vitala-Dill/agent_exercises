import type { ReactElement } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import DashboardLayout from './layouts/DashboardLayout'
import AuthGuard from './components/AuthGuard'
import RequirePermission from './components/RequirePermission'
import Toaster from './components/Toaster'
import { AuthProvider } from './contexts/AuthContext'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Profile from './pages/Profile'
import Settings from './pages/Settings'
import { AgentList, AgentCreate, AgentDetail, AgentTest, AgentVersions, AgentMonitor } from './pages/agent'
import { ModelList, ModelProviders, ModelCreate, ModelTest } from './pages/model'
import { PromptList, PromptCreate, PromptVersions } from './pages/prompt'
import { KnowledgeList, KnowledgeCreate, KnowledgeDetail, KnowledgeDocuments, KnowledgeSegments, KnowledgeTest } from './pages/knowledge'
import { ToolList, ToolCreate, ToolDetail } from './pages/tool'
import { ConversationList, ConversationDetail } from './pages/conversation'
import { AnalyticsUsage, AnalyticsCosts, AnalyticsEvaluation } from './pages/analytics'
import { SystemUsers, SystemRoles, SystemPermissions, SystemApiKeys, SystemAudit, SystemAlerts, SystemSettings } from './pages/system'

function guard(code: string, element: ReactElement) {
  return <RequirePermission code={code}>{element}</RequirePermission>
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster />
        <Routes>
          {/* Login Route - Outside DashboardLayout */}
          <Route path="/login" element={<Login />} />

          {/* Main App Routes - Inside DashboardLayout, protected by AuthGuard */}
          <Route path="/" element={<AuthGuard><DashboardLayout /></AuthGuard>}>
            <Route index element={<Dashboard />} />

            {/* User Routes */}
            <Route path="profile" element={<Profile />} />
            <Route path="settings" element={<Settings />} />

            {/* Agent Routes */}
            <Route path="agents" element={guard('agent:list', <AgentList />)} />
            <Route path="agents/create" element={guard('agent:create', <AgentCreate />)} />
            <Route path="agents/:id" element={guard('agent:list', <AgentDetail />)} />
            <Route path="agents/:id/edit" element={guard('agent:update', <AgentCreate />)} />
            <Route path="agents/:id/test" element={guard('agent:list', <AgentTest />)} />
            <Route path="agents/:id/versions" element={guard('agent:list', <AgentVersions />)} />
            <Route path="agents/:id/monitor" element={guard('agent:list', <AgentMonitor />)} />

            {/* Model Routes */}
            <Route path="models" element={guard('model:list', <ModelList />)} />
            <Route path="models/create" element={guard('model:create', <ModelCreate />)} />
            <Route path="models/:id/edit" element={guard('model:update', <ModelCreate />)} />
            <Route path="models/:id/test" element={guard('model:update', <ModelTest />)} />
            <Route path="models/providers" element={guard('provider:list', <ModelProviders />)} />

            {/* Prompt Routes */}
            <Route path="prompts" element={guard('prompt:list', <PromptList />)} />
            <Route path="prompts/create" element={guard('prompt:create', <PromptCreate />)} />
            <Route path="prompts/:id/edit" element={guard('prompt:update', <PromptCreate />)} />
            <Route path="prompts/:id/versions" element={guard('prompt:list', <PromptVersions />)} />

            {/* Knowledge Routes */}
            <Route path="knowledge" element={guard('knowledge:list', <KnowledgeList />)} />
            <Route path="knowledge/create" element={guard('knowledge:create', <KnowledgeCreate />)} />
            <Route path="knowledge/:id" element={guard('knowledge:list', <KnowledgeDetail />)} />
            <Route path="knowledge/:id/documents" element={guard('knowledge:list', <KnowledgeDocuments />)} />
            <Route path="knowledge/:id/segments" element={guard('knowledge:list', <KnowledgeSegments />)} />
            <Route path="knowledge/:id/test" element={guard('knowledge:retrieval_test', <KnowledgeTest />)} />

            {/* Tool Routes */}
            <Route path="tools" element={guard('tool:list', <ToolList />)} />
            <Route path="tools/create" element={guard('tool:create', <ToolCreate />)} />
            <Route path="tools/:id" element={guard('tool:list', <ToolDetail />)} />

            {/* Conversation Routes */}
            <Route path="conversations" element={<ConversationList />} />
            <Route path="conversations/:id" element={<ConversationDetail />} />

            {/* Analytics Routes */}
            <Route path="analytics" element={<AnalyticsUsage />} />
            <Route path="analytics/costs" element={<AnalyticsCosts />} />
            <Route path="analytics/evaluation" element={<AnalyticsEvaluation />} />

            {/* System Routes */}
            <Route path="system/users" element={guard('user:list', <SystemUsers />)} />
            <Route path="system/roles" element={guard('role:list', <SystemRoles />)} />
            <Route path="system/permissions" element={guard('permission:list', <SystemPermissions />)} />
            <Route path="system/api-keys" element={<SystemApiKeys />} />
            <Route path="system/audit" element={<SystemAudit />} />
            <Route path="system/alerts" element={<SystemAlerts />} />
            <Route path="system/settings" element={<SystemSettings />} />
            <Route path="*" element={<div className="p-6 text-center text-muted-foreground">页面开发中...</div>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
