# 软件代码自动生成系统——前端开发规范（修订版）

## 1. 设计原则
- **界面清晰**：降低学习者使用门槛
- **状态可见**：生成中、运行中、测试中必须显式反馈
- **模块解耦**：页面容器与业务组件分离
- **类型优先**：接口、状态、组件通信全部显式类型化
- **可扩展**：便于新增模型、语言、分析面板、管理员模块

## 2. 推荐目录结构
```text
frontend/
├── src/
│   ├── api/                  # Axios 请求封装与接口模块
│   ├── assets/
│   ├── components/
│   │   ├── layout/
│   │   ├── editor/
│   │   ├── task/
│   │   ├── output/
│   │   ├── test/
│   │   └── common/
│   ├── composables/
│   ├── constants/
│   ├── router/
│   ├── stores/
│   ├── styles/
│   ├── types/
│   ├── utils/
│   ├── views/
│   ├── App.vue
│   └── main.ts
├── public/
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 3. 技术约束
- Vue 3 + TypeScript + Vite
- 使用 Composition API + `<script setup>`
- 状态管理使用 Pinia
- 路由使用 Vue Router
- UI 组件库使用 Element Plus
- 代码编辑器使用 Monaco Editor

## 4. 页面结构定义
### 4.1 页面清单
第一阶段建议至少包含：
- 登录页 `LoginView`
- 注册页 `RegisterView`
- 主工作台 `WorkbenchView`
- 个人中心 `ProfileView`
- 任务详情页 `TaskDetailView`（可与工作台合并）

### 4.2 主工作台布局
采用“三栏 + 底部分析区”布局：
- 左侧栏：历史任务列表（建议 260px ~ 300px）
- 中间栏：需求输入区、模型配置、多轮对话区
- 右侧栏：代码编辑器、输出面板
- 底部栏：测试/静态分析/报表导出区

### 4.3 布局要求
- 支持最小宽度限制，避免编辑器压缩不可用
- 中间与右侧区域可拖拽调整宽度（建议第二阶段）
- 历史任务与输出面板支持滚动区域独立

## 5. 组件拆分建议
### 5.1 布局组件
- `AppLayout.vue`
- `WorkbenchLayout.vue`
- `SidebarTaskList.vue`
- `BottomAnalysisPanel.vue`

### 5.2 业务组件
- `TaskHistoryList.vue`
- `RequirementInput.vue`
- `ModelSelector.vue`
- `LanguageSelector.vue`
- `PromptConversation.vue`
- `CodeEditor.vue`
- `ExecutionOutput.vue`
- `TestResultPanel.vue`
- `StaticAnalysisPanel.vue`
- `ExportReportButton.vue`

### 5.3 通用组件
- `BaseTable.vue`
- `BaseDialog.vue`
- `StatusTag.vue`
- `EmptyState.vue`
- `LoadingBlock.vue`

## 6. 状态管理规范
建议至少建立以下 Pinia Store：
- `useAuthStore`：登录状态、用户信息、Token
- `useTaskStore`：任务列表、当前任务、任务筛选
- `useGenerationStore`：生成状态、对话上下文、当前版本
- `useExecutionStore`：运行结果、运行状态
- `useTestStore`：测试用例、测试结果、分析结果

要求：
- 不在组件中直接写复杂跨模块状态逻辑
- 异步请求优先封装到 store action 或 composable
- 接口返回类型必须与 `types/` 中定义保持一致

## 7. API 调用规范
### 7.1 封装规则
- 所有 HTTP 请求统一由 `src/api/` 管理
- 基于 Axios 创建统一实例
- 自动注入 Token
- 统一响应拦截与错误处理

### 7.2 建议模块划分
- `auth.ts`
- `user.ts`
- `task.ts`
- `generation.ts`
- `execution.ts`
- `test.ts`
- `report.ts`

### 7.3 错误处理
- 401：跳转登录页
- 403：提示无权限
- 500：统一错误提示
- 运行/测试失败：在对应面板展示详细日志，不只弹 Toast

## 8. 类型定义规范
建议在 `src/types/` 中维护：
- `auth.ts`
- `user.ts`
- `task.ts`
- `generation.ts`
- `execution.ts`
- `test.ts`
- `report.ts`
- `common.ts`

核心要求：
- Props、Emits、API 返回、Store State 全部显式定义类型
- 禁止滥用 `any`
- 公共枚举集中维护，如任务状态、运行状态、测试状态

## 9. 组件编码规范
- 组件名使用 PascalCase
- 文件名与组件名一致
- 变量/函数名使用 camelCase
- 常量使用 `UPPER_SNAKE_CASE`
- 复杂页面拆分容器组件与展示组件
- 组件单文件长度建议不超过 300 行，超出需拆分

## 10. Monaco Editor 集成规范
- 支持按语言切换高亮模式
- 支持只读/可编辑模式切换
- 支持代码变更回调
- 预留自动格式化接口
- 保存编辑器内容到当前任务版本草稿

## 11. 用户体验规范
### 11.1 必须有的反馈
- 代码生成中：按钮 loading + 输出占位
- 运行中：显示执行状态与耗时
- 测试中：显示进度与最终统计
- 导出中：显示任务状态，完成后可下载

### 11.2 空状态
需要为空数据场景提供明确提示：
- 无历史任务
- 未生成代码
- 暂无运行记录
- 暂无测试结果

### 11.3 友好提示
- 模型调用失败时展示可读错误
- 沙箱超时要明确提示“运行超时”而非笼统失败
- 表单校验错误就近展示

## 12. 样式规范
- 优先使用 Element Plus 组件能力
- 全局样式与业务样式分离
- 颜色、间距、边框、阴影建议抽离设计 Token
- 保持工作台风格一致，避免页面组件风格割裂

## 13. 权限与路由规范
- 未登录仅可访问登录/注册页
- 受保护页面必须由路由守卫校验 Token
- 页面级权限先按“登录即可访问”实现
- 管理员页预留独立路由模块

## 14. 前端测试规范
建议至少包含：
- 关键组件渲染测试
- Store 逻辑测试
- API Mock 场景测试
- 登录态路由守卫测试

推荐工具：
- Vitest
- Vue Test Utils
- Playwright（第二阶段 e2e）

## 15. 初始化落地建议
第一批优先完成：
1. 路由、Pinia、Axios 初始化
2. 登录/注册页
3. 工作台三栏布局
4. 任务列表与任务详情状态管理
5. Monaco 编辑器集成
6. 生成/运行/测试/导出基础交互
