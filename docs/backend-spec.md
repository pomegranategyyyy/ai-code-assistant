# 软件代码自动生成系统——后端开发规范（修订版）

## 1. 设计原则
- **分层清晰**：接口层、业务层、领域模型、基础设施层解耦
- **统一规范**：统一返回体、统一异常处理、统一鉴权
- **安全优先**：执行沙箱、输入校验、权限隔离必须优先落地
- **可扩展性**：模型接入、语言支持、测试框架支持均采用可插拔设计
- **异步优先**：耗时操作（代码生成、执行、测试、导出）应支持异步化

## 2. 推荐目录结构
```text
backend/
├── app/
│   ├── api/
│   │   ├── deps/                 # 依赖注入
│   │   ├── v1/
│   │   │   ├── auth.py
│   │   │   ├── users.py
│   │   │   ├── tasks.py
│   │   │   ├── generations.py
│   │   │   ├── executions.py
│   │   │   ├── tests.py
│   │   │   └── reports.py
│   ├── core/
│   │   ├── config.py             # 配置管理
│   │   ├── security.py           # JWT/密码加密
│   │   ├── database.py           # DB连接
│   │   ├── logging.py            # 日志配置
│   │   └── exceptions.py         # 自定义异常
│   ├── models/                   # SQLAlchemy ORM模型
│   ├── schemas/                  # Pydantic 请求/响应模型
│   ├── repositories/             # 数据访问层
│   ├── services/                 # 业务逻辑层
│   │   ├── auth_service.py
│   │   ├── user_service.py
│   │   ├── task_service.py
│   │   ├── model_gateway_service.py
│   │   ├── generation_service.py
│   │   ├── sandbox_service.py
│   │   ├── execution_service.py
│   │   ├── test_service.py
│   │   └── report_service.py
│   ├── integrations/
│   │   ├── llm/                  # 大模型适配层
│   │   │   ├── base.py
│   │   │   ├── qwen_adapter.py
│   │   │   └── wenxin_adapter.py
│   │   └── sandbox/
│   │       └── docker_runner.py
│   ├── tasks/                    # Celery/RQ异步任务
│   ├── utils/
│   └── main.py
├── tests/
├── alembic/
├── Dockerfile
├── pyproject.toml
└── .env.example
```

## 3. 分层职责
### 3.1 API 层
负责：
- 接收请求
- 参数校验
- 调用 Service
- 返回统一响应

不得在 API 层直接编写复杂业务逻辑。

### 3.2 Service 层
负责：
- 业务流程编排
- 权限校验
- 状态流转控制
- 调用仓储层和外部集成层

### 3.3 Repository 层
负责：
- 数据库 CRUD
- 查询封装
- 屏蔽 ORM 细节

### 3.4 Integration 层
负责：
- 第三方模型 API 接入
- Docker/系统命令调用
- 报表生成等外部能力集成

## 4. 配置管理规范
- 环境变量统一通过 `pydantic-settings` 或等效方案管理
- 配置分环境：`dev` / `test` / `prod`
- 必须提供 `.env.example`
- 严禁将真实密钥写入仓库

建议配置项：
- `APP_NAME`
- `APP_ENV`
- `SECRET_KEY`
- `ACCESS_TOKEN_EXPIRE_MINUTES`
- `DATABASE_URL`
- `REDIS_URL`
- `DOCKER_HOST`
- `SANDBOX_TIMEOUT_SECONDS`
- `SANDBOX_MEMORY_LIMIT`
- `SANDBOX_CPU_LIMIT`
- `LLM_PROVIDER_DEFAULT`
- `QWEN_API_KEY`
- `WENXIN_API_KEY`

## 5. 数据模型规范
### 5.1 核心实体
建议至少包含以下表：
- `users`：用户
- `tasks`：任务主表
- `task_messages`：任务对话消息
- `code_versions`：代码版本
- `executions`：运行记录
- `test_cases`：测试用例
- `test_runs`：测试执行记录
- `analysis_reports`：静态分析/综合分析记录
- `export_records`：报表导出记录（可选）

### 5.2 关键关系
- 一个用户有多个任务
- 一个任务有多条消息、多版代码、多次执行、多次测试
- 一次测试运行可对应多个测试用例结果

### 5.3 通用字段
每张业务表建议包含：
- `id`
- `created_at`
- `updated_at`
- `created_by`（按需）
- `is_deleted`（如采用软删除）

## 6. 任务状态机
### 6.1 任务状态
`draft` → `generating` → `generated` → `running` / `testing` → `completed` / `failed`

### 6.2 运行状态
- `pending`
- `running`
- `success`
- `failed`
- `timeout`
- `killed`

### 6.3 测试状态
- `pending`
- `running`
- `passed`
- `failed`
- `partial_passed`
- `error`

所有耗时任务必须有明确状态字段，不允许仅靠前端推断。

## 7. API 规范
### 7.1 基础路径
`/api/v1`

### 7.2 鉴权方式
- JWT Bearer Token
- Header：`Authorization: Bearer <token>`

### 7.3 统一响应格式
```json
{
  "code": 200,
  "message": "success",
  "data": {},
  "request_id": "uuid"
}
```

### 7.4 错误响应格式
```json
{
  "code": 4001,
  "message": "validation error",
  "data": null,
  "request_id": "uuid",
  "errors": [
    {
      "field": "username",
      "reason": "already exists"
    }
  ]
}
```

### 7.5 建议接口清单
#### 认证模块
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `POST /auth/reset-password`
- `GET /auth/me`

#### 用户模块
- `GET /users/profile`
- `PUT /users/profile`
- `PUT /users/password`

#### 任务模块
- `POST /tasks`
- `GET /tasks`
- `GET /tasks/{task_id}`
- `PUT /tasks/{task_id}`
- `DELETE /tasks/{task_id}`

#### 代码生成模块
- `POST /tasks/{task_id}/generate`
- `POST /tasks/{task_id}/messages`
- `GET /tasks/{task_id}/versions`
- `GET /tasks/{task_id}/versions/{version_id}`

#### 执行模块
- `POST /tasks/{task_id}/execute`
- `GET /executions/{execution_id}`
- `GET /tasks/{task_id}/executions`

#### 测试模块
- `POST /tasks/{task_id}/tests`
- `POST /tasks/{task_id}/tests/run`
- `GET /tasks/{task_id}/tests/runs`

#### 报表模块
- `POST /tasks/{task_id}/export`
- `GET /exports/{export_id}`

## 8. 模型接入规范
### 8.1 统一接口
定义抽象基类：
- `generate_code(prompt, language, context)`
- `chat(messages, config)`
- `health_check()`

### 8.2 返回结构统一
```python
class LLMGenerationResult(BaseModel):
    content: str
    model_name: str
    prompt_tokens: int | None = None
    completion_tokens: int | None = None
    latency_ms: int | None = None
    finish_reason: str | None = None
```

### 8.3 约束
- 每个模型适配器独立实现
- Service 层只依赖统一接口，不依赖具体厂商 SDK
- 模型异常必须转换为系统统一异常

## 9. 沙箱执行规范
### 9.1 执行原则
- 所有用户代码必须在隔离环境执行
- 后端主进程禁止直接执行用户代码
- 每次执行使用独立容器或隔离会话

### 9.2 限制项
必须设置：
- 超时时间
- CPU 限额
- 内存上限
- 磁盘写入限制（如可行）
- 网络访问策略（默认禁止外网访问）

### 9.3 输出采集
需采集：
- 标准输出
- 标准错误
- 退出码
- 执行时长
- 容器状态

### 9.4 支持语言
第一阶段建议支持：
- Python
- JavaScript（Node.js）
- Java

## 10. 测试与静态分析规范
### 10.1 后端测试
至少包含：
- 单元测试
- API 集成测试
- 鉴权测试
- 任务状态流转测试
- 沙箱服务模拟测试

### 10.2 代码质量工具
建议接入：
- `pytest`
- `pytest-asyncio`
- `httpx`
- `ruff`
- `black`
- `mypy`（可选）

### 10.3 静态分析接入
- Python：`flake8` 或 `ruff`
- JavaScript：`ESLint`
- Java：`Checkstyle`（第二阶段）

## 11. 异常与日志规范
### 11.1 异常分类
- 业务异常
- 参数异常
- 鉴权异常
- 第三方服务异常
- 沙箱执行异常
- 系统异常

### 11.2 日志要求
- 所有请求生成 `request_id`
- 记录接口耗时
- 记录模型调用耗时与结果状态
- 不记录密码、Token、密钥等敏感信息

## 12. 安全规范
- 密码使用强哈希算法存储（如 bcrypt）
- 严格校验上传内容类型与大小
- 接口限流（登录、生成、执行建议限流）
- 防止越权访问：任何任务、执行、报表查询都必须校验所属用户
- 防止提示注入影响系统控制逻辑：系统提示词与用户输入分层管理

## 13. 代码风格规范
- Python 版本：3.11+
- 使用类型注解
- 函数职责单一
- Service 函数命名采用动词短语，如 `create_task`、`run_execution`
- 模块命名小写下划线风格

## 14. 初始化落地建议
第一批优先实现顺序：
1. 用户认证模块
2. 任务主表 + 代码版本表
3. 模型接入抽象层
4. 代码生成接口
5. 沙箱执行接口
6. 历史任务查询
7. 报表导出
