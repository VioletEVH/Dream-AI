# Dream AI 多模型对话 / Agent 平台

接入多家厂商模型的对话平台。除了对话本身，还有一套完整的用户、会话、按 token 计费的积分体系，以及需要用户逐步确认的 Agent 工具调用。

## 截图

### 对话与渲染

| 首屏 | 普通对话 |
| --- | --- |
| ![首屏](screenshots/normal.png) | ![普通对话](screenshots/origin.png) |

| 代码高亮 | 表格 |
| --- | --- |
| ![代码高亮](screenshots/code.png) | ![表格](screenshots/table.png) |

### 多模态

| 上传图片 | 识别结果 |
| --- | --- |
| ![上传图片](screenshots/multi-modal.png) | ![识别结果](screenshots/multi-modal-result.png) |

### Agent

| 工具调用过程 | 调用前请求确认 |
| --- | --- |
| ![Agent 过程](screenshots/agent-start.png) | ![Agent 确认](screenshots/agent-confirm.png) |

### 模型与计费

| 模型广场 | 模型切换 |
| --- | --- |
| ![模型广场](screenshots/models-plaza.png) | ![模型切换](screenshots/models-select.png) |

| 积分总览 | 消费明细 |
| --- | --- |
| ![积分总览](screenshots/score-detail-1.png) | ![消费明细](screenshots/score-detail-2.png) |

### 移动端

| 对话 | 账户菜单 |
| --- | --- |
| ![移动端对话](screenshots/mobile-chat.png) | ![移动端账户](screenshots/mobile-account.png) |

<details>
<summary>其他截图</summary>

| 厂商切换 | 历史对话 |
| --- | --- |
| ![厂商切换](screenshots/upstream-select.png) | ![历史对话](screenshots/history.png) |

</details>

## 技术栈

### 前端

- Next.js 16（App Router）
- React 19
- Tailwind CSS 4
- react-markdown + rehype-highlight

### 后端

- Next.js Route Handler
- MySQL 8 + mysql2（没用 ORM，SQL 手写）
- Docker Compose 跑本地数据库
- 表结构变更全部以 `migrations/*.sql` 表达，由 `scripts/migrate.js` 按文件名顺序执行

### 接入的厂商

智谱、DeepSeek、Moonshot，以及一个中转平台（OpenAI 兼容格式和 Anthropic 格式各一个入口）。厂商地址和对应的环境变量名集中在 `app/server/lib/providerEndpoint.js`。

## 功能

- 流式对话，支持中途停止生成，已生成的部分会落库
- 多模型切换，模型能力（上下文长度、是否支持视觉、推理强度）配置
- 会话列表、历史记录、按时间分组
- 图片和文本附件上传，发给无视觉能力的模型时按规则降级或拒绝
- 按 token 计费的积分扣减，包含流水和明细两种账单
- Agent 模式：联网搜索、网页抓取，调用工具前需要用户确认
- 亮暗主题切换、移动端 PWA 安装

## 设计说明

### 1. 流式中断的落库时机

客户端断开连接时，框架对返回的流执行的是 cancel 而不是 close，所以流结束回调不会触发，已经累积的内容随函数作用域一起没了。这是"后端什么都存不进去"的机制性原因。

改成由请求的 AbortSignal 落库。一次请求里有三个地方可能代表"这轮结束了"：正常结束、客户端断开、解析自己的累积逻辑出错。三者共用同一个幂等入口，并且这个入口要同时罩住落库、计费和状态更新——只罩住扣费那部分的时候，明细表的唯一键上线第一天就抓出了同一请求被结算两次。

### 2. 账单和明细分成两张表

`score_log` 是账单，一次请求一行，用请求级唯一键保证同一请求不会重复入账。`llm_call` 是明细，一次模型调用一行，用于和厂商账单对账。

结算时按请求聚合求和，不在内存里累加。总量来自数据库里已经发生的事实，所以中途失败、续跑、重复触发结算都不会算错。

Agent 模式天然是多次调用，不能拿最后一次的 prompt_tokens 当整笔用量——那是最终上下文的大小，不是账单。模型不记事，每轮都要重发全部历史，第一轮的内容在四次调用里付了四次钱。实测按最后一次计费只有真实开销的六成。

另外中断时拿不到厂商的 usage（它只在流正常结束的最后一个数据块里），这种情况下按内容长度估算，并且在明细里单独标记是估算值，否则以后对账会以为账错了。

### 3. 认证

不透明 token 存 httpOnly cookie，服务端有一张会话表，只存 token 哈希之后的值。没用 JWT 存 localStorage，理由是积分和订阅属于随时会变的可变现状态，必须能即时撤销会话，而 JWT 的无状态优势在这个项目里用不上。

登出用软删除而不是删行，这样账号被盗之后还能查到攻击者的登录时间和被踢时刻。代价是每一次相关查询都必须带上"未撤销"这个条件值，漏写一次登出就失效了。

鉴权在每个路由和 sql 里都涉及。

### 4. Agent 工具调用

工具有两个：联网搜索和网页抓取，都标成需要确认。模型决定调用工具之后不直接执行，先把调用落库，再通过流事件请求用户确认，批准后从该步骤继续，拒绝则终止。

这里的约束是：流式响应一旦返回，HTTP 状态码就已经发出去了，此后后端通知前端只能通过写入流事件加关流事件，在后台任务里 return 一个 Response 是空操作，流不关前端会一直等。所以后台任务整体包了 try/catch/finally，且关流函数做成幂等。

### 5. 附件

文件存在项目外的私有目录，不放 public——public 下的 URL 不经过任何代码，没法鉴权。访问走单独的接口，查询时把用户 id 写进条件里。

上传和发送是分开的：选中文件立刻上传拿到 id，发消息时带上 id。代价是会产生无用的草稿文件，清理语句写在对应的 migration 末尾，定时任务还没做。

图片发给厂商必须转成 base64，不能传自己的地址——厂商在公网访问不到本机，而且这个地址需要带 cookie。附件正文不进消息内容，只有在组装请求时才装入。

## 数据模型

表结构在 `migrations/` 下，按序号执行。各表职责：

| 表                            | 用途                                           |
| ----------------------------- | ---------------------------------------------- |
| `user` / `user_session`       | 用户、服务端会话（存 token 哈希，撤销时间）    |
| `sessions_record` / `session` | 会话记录、单条消息（消息带模型名和状态）       |
| `score` / `score_log`         | 积分余额、消费流水（一次请求对应一行）         |
| `llm_call`                    | 模型调用明细（一次调用对应一行，用于真实对账） |
| `agent_step`                  | Agent 的每一步，包括等待确认的中间状态         |
| `attachment`                  | 附件，指向为空表示草稿                         |

两张台账（`score_log`、`llm_call`）对消息和会话用的是普通列而不是外键。用户删对话是合法操作，外键设级联会把消费记录一起抹掉，设限制则直接导致消息删不掉——台账必须比它记录的业务行活得久，所以可以存在孤儿行，同时保存模型名、花费和时间，因为版本号、模型计费等都会动态改变，在此处留下真实的数据，便于未来对账。

## 目录结构

```
app/
  (main)/          页面：chat / models / history / score / subscribe / auth
  api/             路由 Route Handler
  components/      组件
  context/         全局状态
  hooks/           自定义 hook
  lib/             前端工具（请求封装、流式读取、主题、时间格式化）
  server/lib/      服务端工具（连接池、鉴权、计费、Agent、附件、流协议）
  shared/          前后端共用（模型配置、枚举、接口常量、错误码）
migrations/        表结构变更，按序号执行
scripts/           migrate / seed
```

## 本地运行

需要 Node.js 和 Docker（MySQL 镜像）。

```bash
# 1. 起数据库
npm run docker

# 2. 建表
npm run migrate

# 3. 塞点初始数据（可选）
npm run seed

# 4. 启动
npm run dev
```

`.env.local` 需要这些变量：

```
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=next_js

ZHIPU_API_KEY=
DEEPSEEK_API_KEY=
MOONSHOT_API_KEY=
GPTGOD_API_KEY=

TAVILY_API_KEY=       # Agent 的联网搜索
UPLOAD_DIR=           # 附件存放目录，不填用项目下的 var/uploads
ALLOW_REGISTER=       # 关掉注册入口
NEXT_PUBLIC_SITE_URL=
```

数据库地址统一用 `127.0.0.1`。

## 还没做的部分

- 支付没有接入，充值页只预留了一个扩展点
- Agent 只有两个工具，没有计划和反思环节
- 长会话的历史消息是全量渲染，消息多了首屏会慢，没做虚拟列表
- 附件的孤儿文件清理只写了 SQL，没有定时任务
- 缓存命中、上下文压缩、多模态图片分辨率建模
- 没有国内备案 https，只通过 cloudflare 代理部署到公网，响应较慢，正在进行测试优化
- 不同厂商的适配器，仍旧存在安全问题
