# 阅读思维成长系统

一个面向 2026.6.16 - 2026.8.30 的跨学科阅读、主动回忆、间隔复习、应用实验和个人原则沉淀网站。

技术栈：Next.js + TypeScript + Tailwind CSS + Supabase。

## 当前 MVP 已实现

- 登录 / 注册入口
- Supabase 云端同步数据层
- 未配置 Supabase 时的 mock 演示模式
- Dashboard 首页统计
- 2026.6.16 - 2026.8.30 阅读计划
- 每日阅读打卡
- 自动生成知识卡片
- 复习中心和间隔复习规则
- 应用实验
- 知识库搜索
- 个人原则体系
- 每周复盘
- Markdown / CSV 导出
- 移动端适配

## 安装依赖

```bash
npm install
```

## 本地运行

```bash
npm run dev
```

打开：

```text
http://localhost:3000
```

## 环境变量

复制 `.env.example` 为 `.env.local`：

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

如果不配置环境变量，项目会进入 mock 演示模式。mock 模式只用于体验结构，不负责跨设备同步。

## Supabase 建表

1. 创建 Supabase 项目。
2. 进入 SQL Editor。
3. 运行 [docs/supabase.sql](docs/supabase.sql)。
4. 在 Authentication 里开启 Email 登录。
5. 把 Project URL 和 publishable key 写入 `.env.local`。如果你的项目界面显示的是 Legacy anon key，也可以使用 `NEXT_PUBLIC_SUPABASE_ANON_KEY`。

SQL 会创建：

- `users`
- `books`
- `reading_plan`
- `checkins`
- `knowledge_cards`
- `review_logs`
- `application_experiments`
- `principles`
- `review_questions`
- `weekly_reflections`

并开启 RLS。用户只能读写自己的打卡、卡片、复习、实验、原则和周复盘。书籍、计划、题库是登录用户可读的公共数据。

## 如何保证跨设备同步

跨设备同步依赖 Supabase：

1. 用户在电脑、手机、平板使用同一个账号登录。
2. 每次保存打卡、知识卡片、复习、实验、原则、周复盘时，数据写入 Supabase。
3. 任何设备登录后都会从 Supabase 拉取同一份数据。
4. RLS 使用 `auth.uid() = user_id` 隔离不同用户的数据。

## 部署到 Vercel

1. 把项目推到 GitHub。
2. Vercel 导入仓库。
3. Framework 选择 Next.js。
4. 在 Vercel Project Settings -> Environment Variables 添加：

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

5. 部署后，在 Supabase Authentication 的 URL Configuration 中加入 Vercel 域名。

## 项目结构

```text
reading-growth-system
├─ docs
│  └─ supabase.sql              # Supabase 建表、RLS、初始数据
├─ src
│  ├─ app
│  │  ├─ globals.css            # Tailwind 全局样式
│  │  ├─ layout.tsx             # App 布局
│  │  └─ page.tsx               # MVP 主界面
│  └─ lib
│     ├─ plan.ts                # 书单、阶段、阅读计划生成
│     ├─ questions.ts           # 12 本书跨学科思考题
│     ├─ review.ts              # 间隔复习规则
│     ├─ stats.ts               # Dashboard 统计
│     ├─ store.ts               # Supabase / mock 数据层
│     ├─ supabase.ts            # Supabase client
│     └─ types.ts               # 业务类型
```

## 主要页面说明

- Dashboard：首页知识仪表盘，展示今日任务、待复习、阅读时长、连续打卡、热力图和前日复盘。
- Reading Plan：按周查看完整阅读计划，可点击日期补打卡。
- Daily Check-in：核心输入页，引导记录观点、解释、例子、应用、问题和原则。
- Review Center：主动回忆复习，到期卡片按复习结果更新下次日期。
- Knowledge Cards：知识卡片新建、编辑、删除、筛选。
- Application Lab：把知识点转成具体应用实验。
- Knowledge Base：汇总打卡、卡片、实验和原则，支持关键词搜索。
- Principles：沉淀个人原则体系。
- Weekly Reflection：每周复盘报告。

## 后续扩展方向

- 拆分为独立路由：`/dashboard`、`/plan`、`/checkin` 等。
- 增加 Recharts 折线图和掌握程度分布图。
- 给 Knowledge Base 增加书籍、主题、掌握程度多条件筛选。
- 增加从知识卡片一键生成应用实验。
- 增加从应用实验完成结果一键转化原则。
- 接入 AI API 自动生成复盘摘要和应用建议。
- 增加 PWA，让手机桌面打开更像原生应用。
