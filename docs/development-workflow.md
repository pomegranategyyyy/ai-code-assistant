# 软件代码自动生成系统——项目初始化与协作规范

## 1. 仓库组织建议
建议采用 Monorepo：
```text
ai-code-generator/
├── frontend/                # Vue3 前端
├── backend/                 # FastAPI 后端
├── sandbox/                 # Docker 语言镜像与执行脚本
├── docs/                    # 项目文档
├── scripts/                 # 启动/构建/初始化脚本
├── .editorconfig
├── .gitignore
├── README.md
└── docker-compose.yml
```

原因：
- 前后端与沙箱配置紧密耦合
- 文档、脚本、部署配置统一管理更方便
- 适合课程项目和中小型团队协作

## 2. 分支策略
建议采用简化 Git Flow：
- `main`：稳定可发布分支
- `develop`：日常集成分支
- `feature/*`：功能开发分支
- `fix/*`：缺陷修复分支

## 3. 提交规范
建议采用 Conventional Commits：
- `feat:` 新功能
- `fix:` 修复
- `refactor:` 重构
- `docs:` 文档
- `style:` 样式调整
- `test:` 测试
- `chore:` 构建/依赖/脚本

示例：
- `feat: add task generation api`
- `fix: handle sandbox timeout status`
- `docs: refine backend specification`

## 4. 文档规范
项目至少维护以下文档：
- `README.md`：项目简介与启动方式
- `docs/requirements.md`：需求说明书
- `docs/project-overview.md`：项目概述
- `docs/backend-spec.md`：后端规范
- `docs/frontend-spec.md`：前端规范
- `docs/api-design.md`：接口设计
- `docs/db-design.md`：数据库设计
- `docs/sandbox-design.md`：沙箱设计

## 5. 命名规范
### 5.1 通用命名
- 目录名：小写中划线或下划线，项目内部保持一致
- Python 文件：`snake_case`
- Vue 组件：`PascalCase.vue`
- TS 文件：推荐 `camelCase` 或按模块命名一致即可
- 数据库表：复数名词 + 下划线，如 `code_versions`
- API 路径：资源化命名，如 `/tasks/{id}/execute`

### 5.2 数据库字段
- 主键统一 `id`
- 外键统一 `{resource}_id`
- 时间字段统一 `created_at`、`updated_at`
- 布尔字段统一 `is_xxx`
- 状态字段统一 `status`

## 6. 环境规范
### 6.1 本地环境
- Python 3.11+
- Node.js 20+
- pnpm 或 npm（二选一，团队统一）
- Docker Desktop
- MySQL 8.x（或开发期 SQLite）

### 6.2 环境变量文件
- 前端：`.env.development` / `.env.production`
- 后端：`.env`
- 不提交真实密钥

## 7. 质量门禁建议
### 7.1 前端
- ESLint
- Prettier
- TypeScript 类型检查
- Vitest

### 7.2 后端
- Ruff
- Black
- Pytest
- 类型检查（可选 mypy）

### 7.3 CI 最低门槛
每次合并前至少执行：
- 前端 lint + build
- 后端 lint + test
- 文档结构校验（可选）

## 8. MVP 功能拆分建议
### 8.1 里程碑一：基础框架
- 仓库初始化
- 前后端脚手架创建
- 登录注册
- 基础布局

### 8.2 里程碑二：代码生成闭环
- 新建任务
- 生成代码
- 保存代码版本
- 运行代码

### 8.3 里程碑三：验证与追踪
- 测试执行
- 静态分析
- 历史任务查询
- 导出报表

## 9. 建议优先补充的设计文档
在正式编码前，建议再补 3 份文档：
1. **数据库设计文档**：ER 图、字段、索引、状态枚举
2. **接口设计文档**：请求/响应示例、错误码
3. **沙箱设计文档**：容器镜像、执行流程、安全策略

## 10. 初始版本验收标准
- 项目可一键启动前后端开发环境
- 用户可完成注册、登录、创建任务、生成代码、运行代码
- 历史任务可回看
- 至少支持一种语言（Python）完整闭环
- 文档、目录、接口、状态定义一致，不出现前后端理解偏差
