# docs 文档说明

本目录用于存放 **ai-code-assistant** 项目的全部设计文档、开发规范与交付说明，是项目分析、设计、开发、测试与部署的统一文档入口。

文档体系遵循“**需求 → 总览 → 架构 → 规范 → 设计 → 测试 → 部署 → 协作**”的组织方式，便于后续迭代维护，也方便开发人员快速定位所需资料。

## 文档目录

- `requirements.md`：需求说明  
  记录项目背景、目标用户、功能需求、非功能需求、系统边界及技术栈参考，是整个项目的原始需求依据。

- `project-overview.md`：项目总览  
  用于说明项目目标、核心闭环、MVP 范围、迭代计划、当前阶段重点及不纳入首版的内容。

- `architecture.md`：系统架构设计  
  描述系统整体架构、模块划分、前后端与沙箱关系、核心调用链、数据流与任务执行流程。

- `backend-spec.md`：后端开发规范  
  约定后端目录结构、分层方式、接口组织、错误处理、配置管理、日志规范及安全要求。

- `frontend-spec.md`：前端开发规范  
  约定前端目录结构、页面与组件拆分、状态管理、接口调用规范、编辑器集成及界面交互要求。

- `api-design.md`：接口设计  
  定义系统 API，包括统一响应格式、错误码、鉴权机制、接口清单、请求响应结构及分页规范。

- `db-design.md`：数据库设计  
  定义核心数据表、字段、约束、索引、表关系、状态枚举及数据库初始化建议。

- `sandbox-design.md`：代码沙箱设计  
  描述代码执行沙箱的实现思路，包括容器隔离、资源限制、运行流程、安全策略及多语言支持方案。

- `testing-strategy.md`：测试策略  
  说明项目测试范围与方法，包括单元测试、接口测试、前端测试、沙箱执行测试、端到端测试及 CI 集成要求。

- `deployment.md`：部署说明  
  说明本地开发、测试环境与生产环境的部署方式，包括 Docker Compose、环境变量、数据库配置、反向代理与运维注意事项。

- `coding-guidelines.md`：编码规范  
  统一前后端代码风格、命名规范、注释要求、提交前检查及代码评审要求。

- `development-workflow.md`：开发协作流程  
  记录分支策略、提交规范、PR 规范、任务拆分建议、文档维护规则及版本迭代流程。

## 阅读建议

首次接触项目时，建议按以下顺序阅读：

1. `requirements.md`
2. `project-overview.md`
3. `architecture.md`
4. `backend-spec.md` / `frontend-spec.md`
5. `api-design.md`
6. `db-design.md`
7. `sandbox-design.md`
8. `testing-strategy.md`
9. `deployment.md`
10. `coding-guidelines.md`
11. `development-workflow.md`

## 使用原则

- 需求变更优先更新 `requirements.md`
- 范围调整优先更新 `project-overview.md`
- 接口变更必须同步更新 `api-design.md`
- 数据结构变更必须同步更新 `db-design.md`
- 沙箱实现调整必须同步更新 `sandbox-design.md`
- 开发规范调整需同步更新对应 spec 或 guidelines 文档

## 当前状态说明

当前 docs 目录已经完成基础结构整理，部分核心文档已具备初版内容，部分专项文档仍可在后续迭代中逐步补充完善。文档维护遵循“**先设计、后实现；先更新文档、再同步代码**”的原则，确保项目实现与设计保持一致。
