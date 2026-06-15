# GitHub Pages 部署说明

这个项目已经配置好 GitHub Pages 自动部署：

```text
.github/workflows/deploy-github-pages.yml
```

## 重要提醒

GitHub Pages 只负责托管前端网页。登录和数据同步仍然依赖 Supabase。

所以国内网络下：

- GitHub Pages 可能不稳定。
- Supabase 也可能不稳定。
- 如果你需要长期稳定使用，阿里云/腾讯云/香港服务器会更合适。

## 部署步骤

1. 在 GitHub 新建仓库，例如：

```text
reading-growth-system
```

2. 把本项目推送到 GitHub 仓库的 `main` 分支。

3. 进入仓库：

```text
Settings -> Secrets and variables -> Actions
```

添加两个 Repository secrets：

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

这两个值来自本地 `.env.local`。

4. 进入仓库：

```text
Settings -> Pages
```

把 Source 设置为：

```text
GitHub Actions
```

5. 推送代码到 `main` 后，GitHub Actions 会自动构建并发布。

## 网站地址

如果仓库名是 `reading-growth-system`，默认网址通常是：

```text
https://你的GitHub用户名.github.io/reading-growth-system/
```

如果仓库名是 `你的GitHub用户名.github.io`，默认网址通常是：

```text
https://你的GitHub用户名.github.io/
```

## Supabase 设置

部署后进入 Supabase：

```text
Authentication -> URL Configuration
```

把 GitHub Pages 地址加入允许列表，例如：

```text
https://你的GitHub用户名.github.io/reading-growth-system
https://你的GitHub用户名.github.io/reading-growth-system/**
```

如果你开启邮箱确认，也要把 Site URL 改成 GitHub Pages 地址。
