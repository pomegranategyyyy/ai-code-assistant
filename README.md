# ai-code-assistant

一个面向教学与工程实践的 AI 辅助代码生成平台，支持从自然语言需求到代码生成、运行、测试与结果归档的完整闭环。

## 技术栈

- 前端：Vue 3 + TypeScript + Vite + Element Plus + Pinia
- 后端：FastAPI + SQLAlchemy
- 异步任务：Celery + Redis（预留）
- 代码沙箱：Docker
- 报表导出：Pandas + openpyxl（预留）

## 目录说明

- `frontend/`：前端应用
- `backend/`：后端服务
- `sandbox/`：多语言安全执行容器
- `docker/`：容器与本地开发编排
- `docs/`：项目文档
- `scripts/`：脚本工具

## 快速开始

```bash
cp .env.example .env
bash scripts/dev.sh
```

## 当前状态

当前为项目初始化骨架，已提供：

- 前后端最小入口
- API 路由骨架
- 三栏工作区页面占位
- Docker 开发编排占位
- 沙箱目录与基础镜像占位
- 文档与 CI 占位
