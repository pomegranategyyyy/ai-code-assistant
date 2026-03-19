# AI Code Assistant API 设计文档

## 1. 文档目的
本文档定义 **ai-code-assistant** 项目的后端 API 设计规范，覆盖认证、用户、任务、代码生成、版本管理、代码运行、测试执行、报表导出等核心能力，为前后端联调和后端实现提供统一标准。

本文档面向 **MVP 第一阶段**。

## 2. 总体约定

### 2.1 基础信息
- Base URL：`/api/v1`
- 数据格式：`application/json`
- 鉴权方式：JWT Bearer Token
- 字符编码：UTF-8
- 时间格式：ISO 8601，例如 `2026-03-16T22:30:00+08:00`

### 2.2 请求头约定

#### 公开接口
无需认证。

#### 受保护接口
```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

### 2.3 统一响应格式

#### 成功响应
```json
{
  "code": 0,
  "message": "success",
  "data": {}
}
```

#### 失败响应
```json
{
  "code": 40001,
  "message": "invalid request params",
  "data": null,
  "request_id": "6f58f4d7f8d14e8e9fbe3f7c15dbe501"
}
```

### 2.4 分页响应格式
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "items": [],
    "pagination": {
      "page": 1,
      "page_size": 20,
      "total": 100,
      "total_pages": 5
    }
  }
}
```

### 2.5 错误处理原则
- HTTP 状态码表达传输级结果
- `code` 表达业务错误码
- `message` 提供用户可读错误信息
- `request_id` 便于排查日志

建议映射：
- 200：业务成功
- 400：参数错误
- 401：未登录 / Token 无效
- 403：无权限
- 404：资源不存在
- 409：冲突（如用户名重复、版本冲突）
- 422：业务校验失败
- 500：系统内部错误

## 3. 认证与安全规范

### 3.1 Token 设计
建议采用：
- `access_token`：短时有效，如 2 小时
- `refresh_token`：长时有效，如 7 天或 30 天

### 3.2 安全要求
- 密码仅传输明文一次，服务端保存哈希
- 刷新令牌建议落库并保存哈希
- 重要写操作建议记录 `request_id`
- 不在响应中返回敏感配置，如模型密钥、宿主环境信息

## 4. 资源模型概览
主要资源包括：
- auth
- users
- tasks
- task-versions
- generations
- executions
- test-suites
- test-runs
- exports

## 5. 错误码设计

| code | 含义 |
|---|---|
| 0 | 成功 |
| 40001 | 请求参数错误 |
| 40002 | 字段校验失败 |
| 40101 | 未认证或 Token 无效 |
| 40102 | Token 已过期 |
| 40301 | 无权访问该资源 |
| 40401 | 用户不存在 |
| 40402 | 任务不存在 |
| 40403 | 版本不存在 |
| 40404 | 测试套件不存在 |
| 40901 | 用户名已存在 |
| 40902 | 邮箱已存在 |
| 40903 | 手机号已存在 |
| 40904 | 版本号冲突 |
| 42201 | 模型调用失败 |
| 42202 | 代码执行失败 |
| 42203 | 测试执行失败 |
| 42204 | 导出失败 |
| 42901 | 请求频率过高 |
| 50001 | 系统内部错误 |

## 6. 认证模块 API

---

### 6.1 用户注册
- **Method**：`POST`
- **Path**：`/auth/register`
- **Auth**：否

#### 请求体
```json
{
  "username": "alice",
  "password": "P@ssw0rd123",
  "phone": "13800000000",
  "email": "alice@example.com"
}
```

#### 校验规则
- `username`：3~50 位，字母数字下划线
- `password`：8~32 位，建议至少包含字母和数字
- `phone`：可选，格式校验
- `email`：可选，格式校验

#### 成功响应
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "user_id": 1,
    "username": "alice"
  }
}
```

---

### 6.2 用户登录
- **Method**：`POST`
- **Path**：`/auth/login`
- **Auth**：否

#### 请求体
```json
{
  "username": "alice",
  "password": "P@ssw0rd123"
}
```

#### 成功响应
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "access_token": "<jwt>",
    "refresh_token": "<refresh_token>",
    "token_type": "Bearer",
    "expires_in": 7200,
    "user": {
      "id": 1,
      "username": "alice",
      "email": "alice@example.com",
      "phone": "13800000000"
    }
  }
}
```

---

### 6.3 刷新 Token
- **Method**：`POST`
- **Path**：`/auth/refresh`
- **Auth**：否

#### 请求体
```json
{
  "refresh_token": "<refresh_token>"
}
```

#### 响应
返回新的 `access_token`，可选择轮换 `refresh_token`。

---

### 6.4 退出登录
- **Method**：`POST`
- **Path**：`/auth/logout`
- **Auth**：是

#### 请求体
```json
{
  "refresh_token": "<refresh_token>"
}
```

#### 说明
- 令当前 refresh token 失效
- 也可扩展为“退出所有设备”

---

### 6.5 重置密码
- **Method**：`POST`
- **Path**：`/auth/reset-password`
- **Auth**：是

#### 请求体
```json
{
  "old_password": "old_password",
  "new_password": "new_password"
}
```

## 7. 用户模块 API

---

### 7.1 获取当前用户信息
- **Method**：`GET`
- **Path**：`/users/me`
- **Auth**：是

#### 响应示例
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": 1,
    "username": "alice",
    "nickname": "Alice",
    "email": "alice@example.com",
    "phone": "13800000000",
    "avatar_url": null,
    "created_at": "2026-03-16T22:30:00+08:00"
  }
}
```

---

### 7.2 更新当前用户信息
- **Method**：`PATCH`
- **Path**：`/users/me`
- **Auth**：是

#### 请求体
```json
{
  "nickname": "Alice",
  "email": "alice@example.com",
  "phone": "13800000000",
  "avatar_url": "https://example.com/avatar.png"
}
```

## 8. 任务模块 API

---

### 8.1 创建任务
- **Method**：`POST`
- **Path**：`/tasks`
- **Auth**：是

#### 请求体
```json
{
  "title": "冒泡排序",
  "requirement_text": "用 Python 实现一个冒泡排序函数，并打印排序结果",
  "language": "python",
  "model_provider": "qwen",
  "model_name": "qwen-plus"
}
```

#### 说明
- 仅创建任务，不调用模型
- 若未传 `title`，后端可根据需求自动生成

#### 响应示例
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": 101,
    "title": "冒泡排序",
    "status": "draft"
  }
}
```

---

### 8.2 任务列表
- **Method**：`GET`
- **Path**：`/tasks`
- **Auth**：是

#### 查询参数
| 参数 | 类型 | 必填 | 说明 |
|---|---|---:|---|
| page | int | 否 | 页码，默认 1 |
| page_size | int | 否 | 每页数量，默认 20 |
| keyword | string | 否 | 标题/需求关键词 |
| language | string | 否 | 语言过滤 |
| model_provider | string | 否 | 模型过滤 |
| status | string | 否 | 状态过滤 |
| created_from | string | 否 | 创建起始时间 |
| created_to | string | 否 | 创建截止时间 |

#### 返回字段建议
- 任务基础信息
- `latest_version_no`
- `latest_execution_status`
- `latest_test_status`

---

### 8.3 任务详情
- **Method**：`GET`
- **Path**：`/tasks/{task_id}`
- **Auth**：是

#### 返回内容
- 任务基础信息
- 最新版本摘要
- 最近运行结果摘要
- 最近测试结果摘要

---

### 8.4 更新任务基础信息
- **Method**：`PATCH`
- **Path**：`/tasks/{task_id}`
- **Auth**：是

#### 请求体
```json
{
  "title": "冒泡排序示例",
  "status": "archived"
}
```

---

### 8.5 删除任务
- **Method**：`DELETE`
- **Path**：`/tasks/{task_id}`
- **Auth**：是

#### 说明
- 逻辑删除
- 返回删除后的任务 ID

## 9. 对话与代码生成 API

---

### 9.1 首次生成代码
- **Method**：`POST`
- **Path**：`/tasks/{task_id}/generate`
- **Auth**：是

#### 请求体
```json
{
  "instruction": "请生成完整可运行代码，并添加简单注释",
  "stream": false
}
```

#### 处理逻辑
1. 读取任务原始需求
2. 组装系统提示和用户提示
3. 调用指定模型
4. 创建 `task_messages`
5. 创建 `task_versions(version_no=1)`
6. 更新 `tasks.status=generated`

#### 响应示例
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "task_id": 101,
    "version_id": 1001,
    "version_no": 1,
    "code_content": "def bubble_sort(arr):\n    ...",
    "code_summary": "实现了基础冒泡排序函数",
    "model_provider": "qwen",
    "model_name": "qwen-plus"
  }
}
```

---

### 9.2 增量修改代码
- **Method**：`POST`
- **Path**：`/tasks/{task_id}/revise`
- **Auth**：是

#### 请求体
```json
{
  "instruction": "增加异常处理，并把函数改成返回新数组",
  "base_version_id": 1001,
  "stream": false
}
```

#### 处理逻辑
- 读取任务历史上下文
- 以指定版本或当前版本作为基础
- 生成新版本

#### 响应
返回新的版本信息，结构同首次生成。

---

### 9.3 获取任务对话历史
- **Method**：`GET`
- **Path**：`/tasks/{task_id}/messages`
- **Auth**：是

#### 查询参数
| 参数 | 类型 | 必填 | 说明 |
|---|---|---:|---|
| page | int | 否 | 默认 1 |
| page_size | int | 否 | 默认 50 |

---

### 9.4 保存手工编辑为新版本
- **Method**：`POST`
- **Path**：`/tasks/{task_id}/versions`
- **Auth**：是

#### 请求体
```json
{
  "source": "manual_edit",
  "instruction_text": "手工修复变量命名",
  "code_content": "def bubble_sort(arr):\n    ..."
}
```

#### 说明
- 前端在 Monaco 中编辑后保存
- 保存为新版本，不覆盖旧版本

---

### 9.5 查询版本列表
- **Method**：`GET`
- **Path**：`/tasks/{task_id}/versions`
- **Auth**：是

---

### 9.6 查询版本详情
- **Method**：`GET`
- **Path**：`/tasks/{task_id}/versions/{version_id}`
- **Auth**：是

#### 返回内容
- 代码全文
- 版本来源
- 指令内容
- 生成模型信息
- 父版本信息

## 10. 代码运行 API

---

### 10.1 运行指定版本代码
- **Method**：`POST`
- **Path**：`/tasks/{task_id}/executions`
- **Auth**：是

#### 请求体
```json
{
  "version_id": 1002,
  "stdin_text": "5 4 3 2 1",
  "cpu_limit": 1,
  "memory_limit_mb": 256,
  "timeout_seconds": 5
}
```

#### 说明
- 提交后可以同步等待短任务完成
- 若后续引入队列，可返回执行记录 ID 后由前端轮询

#### 同步成功响应
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "execution_id": 5001,
    "status": "success",
    "stdout_text": "[1, 2, 3, 4, 5]",
    "stderr_text": "",
    "exit_code": 0,
    "execution_time_ms": 45
  }
}
```

---

### 10.2 查询执行列表
- **Method**：`GET`
- **Path**：`/tasks/{task_id}/executions`
- **Auth**：是

---

### 10.3 查询执行详情
- **Method**：`GET`
- **Path**：`/tasks/{task_id}/executions/{execution_id}`
- **Auth**：是

#### 返回内容
- 标准输入/输出/错误
- 执行状态
- 沙箱限制参数
- 平台级错误信息

## 11. 测试管理 API

---

### 11.1 创建测试套件
- **Method**：`POST`
- **Path**：`/tasks/{task_id}/test-suites`
- **Auth**：是

#### 请求体
```json
{
  "name": "基础排序测试",
  "source": "user",
  "framework": "pytest",
  "description": "用于验证升序排序结果"
}
```

---

### 11.2 查询测试套件列表
- **Method**：`GET`
- **Path**：`/tasks/{task_id}/test-suites`
- **Auth**：是

---

### 11.3 新增测试用例
- **Method**：`POST`
- **Path**：`/tasks/{task_id}/test-suites/{suite_id}/cases`
- **Auth**：是

#### 请求体
```json
{
  "case_name": "普通数组排序",
  "input_data": "[5,3,1,2]",
  "expected_output": "[1,2,3,5]",
  "test_code": null,
  "order_no": 1,
  "is_enabled": true
}
```

---

### 11.4 更新测试用例
- **Method**：`PATCH`
- **Path**：`/tasks/{task_id}/test-suites/{suite_id}/cases/{case_id}`
- **Auth**：是

---

### 11.5 删除测试用例
- **Method**：`DELETE`
- **Path**：`/tasks/{task_id}/test-suites/{suite_id}/cases/{case_id}`
- **Auth**：是

---

### 11.6 执行测试
- **Method**：`POST`
- **Path**：`/tasks/{task_id}/test-runs`
- **Auth**：是

#### 请求体
```json
{
  "version_id": 1002,
  "suite_id": 3001,
  "timeout_seconds": 10
}
```

#### 响应示例
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "test_run_id": 7001,
    "status": "passed",
    "total_count": 3,
    "passed_count": 3,
    "failed_count": 0,
    "error_count": 0,
    "pass_rate": 100.0,
    "execution_time_ms": 132
  }
}
```

---

### 11.7 查询测试执行列表
- **Method**：`GET`
- **Path**：`/tasks/{task_id}/test-runs`
- **Auth**：是

---

### 11.8 查询测试执行详情
- **Method**：`GET`
- **Path**：`/tasks/{task_id}/test-runs/{test_run_id}`
- **Auth**：是

#### 返回内容
- 汇总统计
- stdout/stderr
- 单条测试结果列表

## 12. 报表导出 API

---

### 12.1 创建导出任务
- **Method**：`POST`
- **Path**：`/exports`
- **Auth**：是

#### 请求体（单任务导出）
```json
{
  "export_scope": "single_task",
  "task_id": 101
}
```

#### 请求体（条件导出）
```json
{
  "export_scope": "task_list",
  "filters": {
    "language": "python",
    "model_provider": "qwen",
    "created_from": "2026-03-01T00:00:00+08:00",
    "created_to": "2026-03-16T23:59:59+08:00"
  }
}
```

#### 说明
导出内容建议包含以下 Sheet：
- 任务概览
- 代码版本列表
- 测试用例与结果
- 运行记录 / 性能指标

---

### 12.2 查询导出记录列表
- **Method**：`GET`
- **Path**：`/exports`
- **Auth**：是

---

### 12.3 查询导出详情
- **Method**：`GET`
- **Path**：`/exports/{export_id}`
- **Auth**：是

#### 返回示例
```json
{
  "code": 0,
  "message": "success",
  "data": {
    "id": 9001,
    "status": "success",
    "file_name": "task_101_report.xlsx",
    "download_url": "/api/v1/exports/9001/file",
    "expired_at": "2026-03-18T23:59:59+08:00"
  }
}
```

---

### 12.4 下载导出文件
- **Method**：`GET`
- **Path**：`/exports/{export_id}/file`
- **Auth**：是

#### 说明
- 返回文件流
- 若文件已过期，返回 404 或业务错误码

## 13. 下拉配置与元数据 API
首版可选实现，但前端通常会受益于统一元数据接口。

---

### 13.1 获取支持语言列表
- **Method**：`GET`
- **Path**：`/meta/languages`
- **Auth**：否

#### 响应示例
```json
{
  "code": 0,
  "message": "success",
  "data": [
    {"label": "Python", "value": "python"},
    {"label": "JavaScript", "value": "javascript"},
    {"label": "Java", "value": "java"}
  ]
}
```

---

### 13.2 获取模型列表
- **Method**：`GET`
- **Path**：`/meta/models`
- **Auth**：否

#### 响应示例
```json
{
  "code": 0,
  "message": "success",
  "data": [
    {"provider": "qwen", "label": "通义千问", "value": "qwen-plus"},
    {"provider": "wenxin", "label": "文心一言", "value": "ernie-4.0"}
  ]
}
```

## 14. 健康检查与系统接口

---

### 14.1 健康检查
- **Method**：`GET`
- **Path**：`/health`
- **Auth**：否

#### 响应示例
```json
{
  "status": "ok"
}
```

---

### 14.2 API 健康检查
- **Method**：`GET`
- **Path**：`/api/v1/health`
- **Auth**：否

## 15. 接口实现优先级

### P0（MVP 必须）
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `GET /users/me`
- `POST /tasks`
- `GET /tasks`
- `GET /tasks/{task_id}`
- `POST /tasks/{task_id}/generate`
- `POST /tasks/{task_id}/revise`
- `GET /tasks/{task_id}/versions`
- `GET /tasks/{task_id}/versions/{version_id}`
- `POST /tasks/{task_id}/executions`
- `GET /tasks/{task_id}/executions/{execution_id}`
- `POST /tasks/{task_id}/test-runs`
- `GET /tasks/{task_id}/test-runs/{test_run_id}`
- `POST /exports`
- `GET /exports/{export_id}`
- `GET /meta/languages`
- `GET /meta/models`

### P1（推荐补齐）
- `POST /auth/refresh`
- `POST /auth/reset-password`
- `PATCH /users/me`
- `PATCH /tasks/{task_id}`
- `DELETE /tasks/{task_id}`
- `GET /tasks/{task_id}/messages`
- `POST /tasks/{task_id}/versions`
- `GET /tasks/{task_id}/executions`
- `POST /tasks/{task_id}/test-suites`
- `GET /tasks/{task_id}/test-suites`
- `POST /tasks/{task_id}/test-suites/{suite_id}/cases`
- `PATCH /tasks/{task_id}/test-suites/{suite_id}/cases/{case_id}`
- `DELETE /tasks/{task_id}/test-suites/{suite_id}/cases/{case_id}`
- `GET /tasks/{task_id}/test-runs`
- `GET /exports`
- `GET /exports/{export_id}/file`

## 16. 推荐的后端代码组织映射

建议按 FastAPI 路由模块划分：
- `app/api/v1/auth.py`
- `app/api/v1/users.py`
- `app/api/v1/tasks.py`
- `app/api/v1/generation.py`
- `app/api/v1/executions.py`
- `app/api/v1/test_suites.py`
- `app/api/v1/test_runs.py`
- `app/api/v1/exports.py`
- `app/api/v1/meta.py`

## 17. 前后端联调注意事项
- 所有列表接口统一分页结构
- ID 字段统一返回数值型或统一字符串型，避免前端类型混乱
- 代码文本、日志文本可能很长，前端列表接口不要返回全量正文
- 生成、运行、测试接口后续若异步化，尽量保持响应结构兼容
- 流式输出建议使用 SSE，单独定义 `/stream` 接口或 query 参数

## 18. 后续扩展建议
- 增加管理员接口
- 增加模型配置中心接口
- 增加任务分享 / 只读查看接口
- 增加 WebSocket / SSE 实时推送执行状态

