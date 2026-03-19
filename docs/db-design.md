# AI Code Assistant 数据库设计文档

## 1. 文档目的
本文档用于定义 **ai-code-assistant** 项目的数据库逻辑模型、核心表结构、字段约束、索引策略、状态流转与演进原则，作为后端开发、接口设计、测试与部署的统一依据。

当前设计面向 **MVP 第一阶段**，重点支撑以下能力：
- 用户注册、登录、会话管理
- 自然语言需求到代码生成
- 多轮增量修改与代码版本管理
- 沙箱运行与运行结果归档
- 测试用例与测试执行结果归档
- Excel 报表导出记录

## 2. 设计原则

### 2.1 数据库选型
- **开发环境**：SQLite
- **生产环境**：MySQL 8.x
- ORM 建议：SQLAlchemy 2.x
- 迁移工具建议：Alembic

### 2.2 设计目标
- 支持按用户隔离所有任务数据
- 支持任务与代码版本的历史追溯
- 支持运行、测试、导出等操作记录留痕
- 对模型接入、语言扩展、报表扩展保留兼容性
- 控制首版复杂度，避免过度设计

### 2.3 命名规范
- 表名：小写蛇形，复数形式，如 `users`、`task_versions`
- 主键：统一使用 `id`
- 外键：`xxx_id`
- 时间字段：
  - `created_at`
  - `updated_at`
  - 事件时间可使用 `started_at` / `finished_at` / `generated_at`
- 布尔字段：`is_xxx`
- 枚举字段：`status` / `type` / `source`

### 2.4 通用字段规范
除纯关联明细表外，建议大多数核心表包含：
- `id`：主键
- `created_at`：创建时间
- `updated_at`：更新时间

推荐时间类型：
- MySQL：`DATETIME` 或 `TIMESTAMP`
- SQLite：ISO8601 字符串或 ORM 映射的 DateTime

## 3. 业务对象与关系概览

### 3.1 核心实体
- 用户 `users`
- 用户会话 / 刷新令牌 `user_sessions`
- 任务 `tasks`
- 对话消息 `task_messages`
- 代码版本 `task_versions`
- 代码运行记录 `execution_records`
- 测试套件 `test_suites`
- 测试用例 `test_cases`
- 测试执行记录 `test_runs`
- 测试结果明细 `test_run_results`
- 报表导出记录 `export_records`

### 3.2 实体关系
- 一个用户有多个任务
- 一个任务有多条对话消息
- 一个任务有多个代码版本
- 一个代码版本可关联多次运行记录
- 一个任务可有多个测试套件
- 一个测试套件包含多个测试用例
- 一个代码版本可触发多次测试执行
- 一次测试执行包含多个测试结果明细
- 一个用户可发起多次报表导出

## 4. 逻辑 ER 说明

```text
users 1 --- n tasks
users 1 --- n user_sessions
users 1 --- n export_records

tasks 1 --- n task_messages
tasks 1 --- n task_versions
tasks 1 --- n test_suites

task_versions 1 --- n execution_records
task_versions 1 --- n test_runs

test_suites 1 --- n test_cases
test_runs 1 --- n test_run_results
```

## 5. 枚举定义

### 5.1 支持语言 `language`
- `python`
- `javascript`
- `java`

### 5.2 模型提供方 `model_provider`
- `qwen`
- `wenxin`
- `openai`
- `custom`

### 5.3 任务状态 `task_status`
- `draft`：已创建，尚未生成
- `generated`：已生成至少一个代码版本
- `running`：当前有运行任务进行中
- `testing`：当前有测试任务进行中
- `completed`：最近一次关键流程成功完成
- `failed`：最近一次关键流程失败
- `archived`：用户归档

### 5.4 版本来源 `version_source`
- `initial_generate`：首次生成
- `instruction_modify`：增量指令修改
- `manual_edit`：手工编辑保存
- `system_repair`：系统自动修复

### 5.5 执行状态 `execution_status`
- `queued`
- `running`
- `success`
- `failed`
- `timeout`
- `killed`
- `sandbox_error`

### 5.6 测试执行状态 `test_run_status`
- `queued`
- `running`
- `passed`
- `failed`
- `error`
- `timeout`

### 5.7 导出状态 `export_status`
- `pending`
- `processing`
- `success`
- `failed`
- `expired`

## 6. 数据表设计

---

## 6.1 用户表 `users`

### 6.1.1 用途
存储平台用户基础信息与登录身份标识。

### 6.1.2 表结构

| 字段 | 类型 | 非空 | 默认值 | 说明 |
|---|---|---:|---|---|
| id | BIGINT / INTEGER | 是 |  | 主键 |
| username | VARCHAR(50) | 是 |  | 用户名，唯一 |
| password_hash | VARCHAR(255) | 是 |  | 密码哈希 |
| phone | VARCHAR(20) | 否 | NULL | 手机号，唯一，可空 |
| email | VARCHAR(100) | 否 | NULL | 邮箱，唯一，可空 |
| nickname | VARCHAR(50) | 否 | NULL | 昵称 |
| avatar_url | VARCHAR(255) | 否 | NULL | 头像地址 |
| status | VARCHAR(20) | 是 | `active` | 用户状态 |
| last_login_at | DATETIME | 否 | NULL | 最近登录时间 |
| created_at | DATETIME | 是 | CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | 是 | CURRENT_TIMESTAMP | 更新时间 |

### 6.1.3 约束
- `username` 唯一
- `phone` 唯一（允许空值）
- `email` 唯一（允许空值）

### 6.1.4 索引
- `uk_users_username`
- `uk_users_phone`
- `uk_users_email`

---

## 6.2 用户会话表 `user_sessions`

### 6.2.1 用途
用于保存刷新令牌、设备信息和会话失效状态。若首版只使用短期 JWT，也建议保留此表作为扩展点。

### 6.2.2 表结构

| 字段 | 类型 | 非空 | 默认值 | 说明 |
|---|---|---:|---|---|
| id | BIGINT / INTEGER | 是 |  | 主键 |
| user_id | BIGINT / INTEGER | 是 |  | 用户 ID |
| refresh_token_hash | VARCHAR(255) | 是 |  | 刷新令牌哈希 |
| user_agent | VARCHAR(255) | 否 | NULL | 设备信息 |
| ip_address | VARCHAR(64) | 否 | NULL | 登录 IP |
| expires_at | DATETIME | 是 |  | 过期时间 |
| revoked_at | DATETIME | 否 | NULL | 注销时间 |
| created_at | DATETIME | 是 | CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | 是 | CURRENT_TIMESTAMP | 更新时间 |

### 6.2.3 约束
- `user_id` 外键关联 `users.id`

### 6.2.4 索引
- `idx_user_sessions_user_id`
- `idx_user_sessions_expires_at`

---

## 6.3 任务表 `tasks`

### 6.3.1 用途
表示用户发起的一次代码生成任务，是主聚合根。

### 6.3.2 表结构

| 字段 | 类型 | 非空 | 默认值 | 说明 |
|---|---|---:|---|---|
| id | BIGINT / INTEGER | 是 |  | 主键 |
| user_id | BIGINT / INTEGER | 是 |  | 所属用户 |
| title | VARCHAR(200) | 是 |  | 任务标题 |
| requirement_text | TEXT | 是 |  | 原始需求描述 |
| language | VARCHAR(30) | 是 |  | 目标语言 |
| model_provider | VARCHAR(30) | 是 |  | 模型提供方 |
| model_name | VARCHAR(100) | 是 |  | 模型名称 |
| status | VARCHAR(30) | 是 | `draft` | 当前任务状态 |
| latest_version_id | BIGINT / INTEGER | 否 | NULL | 最新版本 ID |
| latest_execution_id | BIGINT / INTEGER | 否 | NULL | 最近执行记录 ID |
| latest_test_run_id | BIGINT / INTEGER | 否 | NULL | 最近测试记录 ID |
| is_deleted | BOOLEAN | 是 | false | 逻辑删除 |
| created_at | DATETIME | 是 | CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | 是 | CURRENT_TIMESTAMP | 更新时间 |

### 6.3.3 说明
- `title` 可由系统根据需求自动截断生成，也可由用户编辑。
- `latest_*` 字段属于查询优化字段，不是强依赖。

### 6.3.4 索引
- `idx_tasks_user_id_created_at`
- `idx_tasks_user_id_status`
- `idx_tasks_language`
- `idx_tasks_model_provider`

---

## 6.4 对话消息表 `task_messages`

### 6.4.1 用途
保存某个任务下的多轮对话上下文，支持增量修改与追溯。

### 6.4.2 表结构

| 字段 | 类型 | 非空 | 默认值 | 说明 |
|---|---|---:|---|---|
| id | BIGINT / INTEGER | 是 |  | 主键 |
| task_id | BIGINT / INTEGER | 是 |  | 任务 ID |
| role | VARCHAR(20) | 是 |  | `user` / `assistant` / `system` |
| content | LONGTEXT / TEXT | 是 |  | 消息内容 |
| related_version_id | BIGINT / INTEGER | 否 | NULL | 关联生成版本 |
| token_usage_prompt | INT | 否 | NULL | 输入 token 数 |
| token_usage_completion | INT | 否 | NULL | 输出 token 数 |
| created_at | DATETIME | 是 | CURRENT_TIMESTAMP | 创建时间 |

### 6.4.3 索引
- `idx_task_messages_task_id_created_at`
- `idx_task_messages_related_version_id`

---

## 6.5 代码版本表 `task_versions`

### 6.5.1 用途
保存任务的每个代码版本，支持首轮生成、增量修改、手工保存和版本回溯。

### 6.5.2 表结构

| 字段 | 类型 | 非空 | 默认值 | 说明 |
|---|---|---:|---|---|
| id | BIGINT / INTEGER | 是 |  | 主键 |
| task_id | BIGINT / INTEGER | 是 |  | 所属任务 |
| version_no | INT | 是 |  | 版本号，从 1 递增 |
| source | VARCHAR(30) | 是 |  | 版本来源 |
| instruction_text | TEXT | 否 | NULL | 本次变更指令 |
| code_content | LONGTEXT / TEXT | 是 |  | 代码正文 |
| code_summary | TEXT | 否 | NULL | 代码说明摘要 |
| language | VARCHAR(30) | 是 |  | 语言冗余字段，便于查询 |
| model_provider | VARCHAR(30) | 否 | NULL | 生成模型提供方 |
| model_name | VARCHAR(100) | 否 | NULL | 生成模型名称 |
| parent_version_id | BIGINT / INTEGER | 否 | NULL | 父版本 ID |
| is_current | BOOLEAN | 是 | false | 是否当前版本 |
| generated_at | DATETIME | 是 | CURRENT_TIMESTAMP | 生成/保存时间 |
| created_at | DATETIME | 是 | CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | 是 | CURRENT_TIMESTAMP | 更新时间 |

### 6.5.3 约束
- `(task_id, version_no)` 唯一

### 6.5.4 索引
- `uk_task_versions_task_id_version_no`
- `idx_task_versions_task_id_generated_at`
- `idx_task_versions_parent_version_id`
- `idx_task_versions_is_current`

---

## 6.6 代码运行记录表 `execution_records`

### 6.6.1 用途
记录代码在沙箱中的一次运行结果。

### 6.6.2 表结构

| 字段 | 类型 | 非空 | 默认值 | 说明 |
|---|---|---:|---|---|
| id | BIGINT / INTEGER | 是 |  | 主键 |
| task_id | BIGINT / INTEGER | 是 |  | 任务 ID |
| version_id | BIGINT / INTEGER | 是 |  | 代码版本 ID |
| language | VARCHAR(30) | 是 |  | 执行语言 |
| stdin_text | LONGTEXT / TEXT | 否 | NULL | 标准输入 |
| stdout_text | LONGTEXT / TEXT | 否 | NULL | 标准输出 |
| stderr_text | LONGTEXT / TEXT | 否 | NULL | 标准错误 |
| exit_code | INT | 否 | NULL | 退出码 |
| status | VARCHAR(30) | 是 | `queued` | 执行状态 |
| cpu_limit | INT | 否 | NULL | CPU 限制（核或配额） |
| memory_limit_mb | INT | 否 | NULL | 内存限制 MB |
| timeout_seconds | INT | 否 | NULL | 超时时间 |
| execution_time_ms | INT | 否 | NULL | 实际执行耗时 |
| sandbox_image | VARCHAR(100) | 否 | NULL | 执行镜像 |
| sandbox_container_id | VARCHAR(100) | 否 | NULL | 容器 ID（可脱敏/截断） |
| error_message | TEXT | 否 | NULL | 平台级错误 |
| started_at | DATETIME | 否 | NULL | 开始执行时间 |
| finished_at | DATETIME | 否 | NULL | 完成时间 |
| created_at | DATETIME | 是 | CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | 是 | CURRENT_TIMESTAMP | 更新时间 |

### 6.6.3 索引
- `idx_execution_records_task_id_created_at`
- `idx_execution_records_version_id_created_at`
- `idx_execution_records_status`

---

## 6.7 测试套件表 `test_suites`

### 6.7.1 用途
表示某个任务下的一组测试集合，可由用户编写或系统生成。

### 6.7.2 表结构

| 字段 | 类型 | 非空 | 默认值 | 说明 |
|---|---|---:|---|---|
| id | BIGINT / INTEGER | 是 |  | 主键 |
| task_id | BIGINT / INTEGER | 是 |  | 任务 ID |
| name | VARCHAR(100) | 是 |  | 测试套件名称 |
| source | VARCHAR(30) | 是 | `user` | `user` / `system` |
| framework | VARCHAR(50) | 否 | NULL | 如 `pytest` / `jest` |
| description | TEXT | 否 | NULL | 描述 |
| created_by | BIGINT / INTEGER | 否 | NULL | 创建用户 |
| created_at | DATETIME | 是 | CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | 是 | CURRENT_TIMESTAMP | 更新时间 |

### 6.7.3 索引
- `idx_test_suites_task_id`

---

## 6.8 测试用例表 `test_cases`

### 6.8.1 用途
存储测试套件中的单条测试用例定义。

### 6.8.2 表结构

| 字段 | 类型 | 非空 | 默认值 | 说明 |
|---|---|---:|---|---|
| id | BIGINT / INTEGER | 是 |  | 主键 |
| suite_id | BIGINT / INTEGER | 是 |  | 测试套件 ID |
| case_name | VARCHAR(100) | 是 |  | 用例名称 |
| input_data | LONGTEXT / TEXT | 否 | NULL | 输入数据 |
| expected_output | LONGTEXT / TEXT | 否 | NULL | 预期输出 |
| test_code | LONGTEXT / TEXT | 否 | NULL | 框架测试代码 |
| order_no | INT | 是 | 1 | 排序号 |
| is_enabled | BOOLEAN | 是 | true | 是否启用 |
| created_at | DATETIME | 是 | CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | 是 | CURRENT_TIMESTAMP | 更新时间 |

### 6.8.3 索引
- `idx_test_cases_suite_id_order_no`

---

## 6.9 测试执行记录表 `test_runs`

### 6.9.1 用途
表示针对某个代码版本发起的一次测试执行。

### 6.9.2 表结构

| 字段 | 类型 | 非空 | 默认值 | 说明 |
|---|---|---:|---|---|
| id | BIGINT / INTEGER | 是 |  | 主键 |
| task_id | BIGINT / INTEGER | 是 |  | 任务 ID |
| version_id | BIGINT / INTEGER | 是 |  | 代码版本 ID |
| suite_id | BIGINT / INTEGER | 否 | NULL | 测试套件 ID |
| status | VARCHAR(30) | 是 | `queued` | 测试状态 |
| total_count | INT | 是 | 0 | 总用例数 |
| passed_count | INT | 是 | 0 | 通过数 |
| failed_count | INT | 是 | 0 | 失败数 |
| error_count | INT | 是 | 0 | 异常数 |
| pass_rate | DECIMAL(5,2) | 否 | NULL | 通过率 0~100 |
| stdout_text | LONGTEXT / TEXT | 否 | NULL | 测试输出 |
| stderr_text | LONGTEXT / TEXT | 否 | NULL | 测试错误输出 |
| execution_time_ms | INT | 否 | NULL | 总耗时 |
| started_at | DATETIME | 否 | NULL | 开始时间 |
| finished_at | DATETIME | 否 | NULL | 完成时间 |
| created_at | DATETIME | 是 | CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | 是 | CURRENT_TIMESTAMP | 更新时间 |

### 6.9.3 索引
- `idx_test_runs_task_id_created_at`
- `idx_test_runs_version_id_created_at`
- `idx_test_runs_suite_id`
- `idx_test_runs_status`

---

## 6.10 测试结果明细表 `test_run_results`

### 6.10.1 用途
记录一次测试执行中每条测试用例的执行结果。

### 6.10.2 表结构

| 字段 | 类型 | 非空 | 默认值 | 说明 |
|---|---|---:|---|---|
| id | BIGINT / INTEGER | 是 |  | 主键 |
| test_run_id | BIGINT / INTEGER | 是 |  | 测试执行 ID |
| test_case_id | BIGINT / INTEGER | 否 | NULL | 测试用例 ID |
| case_name | VARCHAR(100) | 是 |  | 用例名快照 |
| status | VARCHAR(20) | 是 |  | `passed` / `failed` / `error` / `skipped` |
| actual_output | LONGTEXT / TEXT | 否 | NULL | 实际输出 |
| expected_output | LONGTEXT / TEXT | 否 | NULL | 预期输出快照 |
| error_message | TEXT | 否 | NULL | 错误信息 |
| execution_time_ms | INT | 否 | NULL | 单用例耗时 |
| created_at | DATETIME | 是 | CURRENT_TIMESTAMP | 创建时间 |

### 6.10.3 索引
- `idx_test_run_results_test_run_id`
- `idx_test_run_results_test_case_id`

---

## 6.11 报表导出记录表 `export_records`

### 6.11.1 用途
记录用户发起的 Excel 导出任务和结果文件。

### 6.11.2 表结构

| 字段 | 类型 | 非空 | 默认值 | 说明 |
|---|---|---:|---|---|
| id | BIGINT / INTEGER | 是 |  | 主键 |
| user_id | BIGINT / INTEGER | 是 |  | 用户 ID |
| task_id | BIGINT / INTEGER | 否 | NULL | 单任务导出时关联任务 |
| export_scope | VARCHAR(30) | 是 |  | `single_task` / `task_list` |
| status | VARCHAR(30) | 是 | `pending` | 导出状态 |
| file_name | VARCHAR(255) | 否 | NULL | 文件名 |
| file_path | VARCHAR(500) | 否 | NULL | 文件存储路径 |
| file_size_bytes | BIGINT | 否 | NULL | 文件大小 |
| filters_json | JSON / TEXT | 否 | NULL | 导出过滤条件 |
| expired_at | DATETIME | 否 | NULL | 下载过期时间 |
| error_message | TEXT | 否 | NULL | 导出失败原因 |
| created_at | DATETIME | 是 | CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | 是 | CURRENT_TIMESTAMP | 更新时间 |

### 6.11.3 索引
- `idx_export_records_user_id_created_at`
- `idx_export_records_task_id`
- `idx_export_records_status`

---

## 7. 推荐但可后置的扩展表
首版可不实现，但建议在架构层预留：
- `model_configs`：模型配置、密钥引用、参数模板
- `prompt_templates`：系统提示模板版本管理
- `audit_logs`：审计日志
- `attachments`：测试文件、导出文件、用户上传文件
- `admin_users`：管理员账号

## 8. 关键状态流转设计

### 8.1 任务状态流转
```text
draft -> generated -> running/testing -> completed
                      \-> failed
completed -> running/testing
failed -> generated/running/testing
any active state -> archived（用户主动归档）
```

说明：
- `tasks.status` 体现最近一次主流程状态，不等于所有子流程真实明细，明细以 `execution_records` / `test_runs` 为准。
- 若同时存在运行和测试并发任务，建议以“最新操作”更新时间为准更新任务状态，避免状态混乱。

### 8.2 版本递增规则
- 首次生成创建 `version_no = 1`
- 后续每次增量修改 / 手工保存都新增版本
- 同一任务仅允许一个 `is_current = true`
- 不建议覆盖旧版本代码内容

### 8.3 运行状态流转
```text
queued -> running -> success
                 -> failed
                 -> timeout
                 -> killed
                 -> sandbox_error
```

### 8.4 测试状态流转
```text
queued -> running -> passed
                 -> failed
                 -> error
                 -> timeout
```

## 9. 数据一致性规则

### 9.1 用户隔离
所有与业务相关表均必须通过 `user_id` 或可追溯到 `user_id` 的链路进行访问控制。

### 9.2 版本一致性
- 保存新版本时，应在同一事务内：
  1. 旧版本 `is_current` 更新为 `false`
  2. 新版本插入
  3. `tasks.latest_version_id` 更新为新版本
  4. `tasks.status` 更新为 `generated`

### 9.3 运行与测试结果回写
执行完成后建议在同一业务事务中回写：
- 明细记录状态
- `tasks.latest_execution_id` / `latest_test_run_id`
- `tasks.status`
- `tasks.updated_at`

## 10. 删除策略

### 10.1 用户
首版不建议物理删除用户，建议仅禁用账户。

### 10.2 任务
- 采用逻辑删除：`tasks.is_deleted = true`
- 删除任务时可保留历史版本和执行记录，便于审计与恢复

### 10.3 导出文件
- 文件可以物理清理
- 数据库记录保留，状态标记为 `expired`

## 11. 安全与合规要求
- 密码必须使用安全哈希算法保存，如 `bcrypt` 或 `argon2`
- 不得保存明文 token、明文密码、模型 API 密钥
- `stderr/stdout` 建议限制保存长度，避免大文本膨胀
- 容器 ID、宿主信息、路径等敏感平台信息应脱敏处理
- 用户输入的需求、代码和测试用例可能包含敏感信息，导出与日志打印需受控

## 12. 性能与索引建议

### 12.1 高频查询场景
- 按用户分页查询任务列表
- 查询任务详情及其最新版本
- 查询某任务所有版本列表
- 查询某版本最近一次运行 / 测试结果
- 查询导出记录

### 12.2 建议优化
- `tasks` 以 `(user_id, created_at)` 建复合索引
- `task_versions` 以 `(task_id, version_no)` 建唯一索引
- `execution_records` / `test_runs` 以 `(version_id, created_at)` 建索引
- 对大文本字段不建立普通索引

## 13. SQLite 与 MySQL 兼容说明
- `LONGTEXT` 在 SQLite 中可映射为 `TEXT`
- `BOOLEAN` 在 SQLite 中通常映射为 `INTEGER`
- `JSON` 在 SQLite 可退化为 `TEXT`
- 自增主键在 SQLite 与 MySQL 的底层实现不同，应由 ORM 管理
- 枚举类型建议使用 `VARCHAR + 应用层校验`，避免跨数据库兼容成本过高

## 14. 首版建表优先级

### P0（必须）
- `users`
- `user_sessions`
- `tasks`
- `task_messages`
- `task_versions`
- `execution_records`
- `test_runs`
- `export_records`

### P1（建议尽快补齐）
- `test_suites`
- `test_cases`
- `test_run_results`

### P2（扩展）
- `model_configs`
- `prompt_templates`
- `audit_logs`
- `attachments`

## 15. 建议的 SQLAlchemy 模块划分
- `app/models/user.py`
- `app/models/session.py`
- `app/models/task.py`
- `app/models/task_message.py`
- `app/models/task_version.py`
- `app/models/execution_record.py`
- `app/models/test_suite.py`
- `app/models/test_case.py`
- `app/models/test_run.py`
- `app/models/test_run_result.py`
- `app/models/export_record.py`

## 16. 后续演进建议
- 第二阶段增加模型配置中心与调用审计
- 第三阶段增加管理员、配额、团队空间
- 若任务量上升，可将运行记录、日志、导出文件元数据拆分冷热存储

