# Minor 收藏助手前端

前端项目使用 Vue 3、Vite、Vue Router 和 Tailwind CSS。当前负责首页、个人收藏后台、公开收藏页和开发登录弹窗。

## 技术栈

- Vue 3
- Vite 6
- Vue Router 4
- Tailwind CSS 3
- 原生 Fetch API

## 本地运行

先确保后端 API 已运行在 `http://localhost:3000`。

```bash
npm install
npm run dev
```

访问：

```text
http://localhost:5173/
```

## 常用命令

```bash
npm run dev      # 启动 Vite 开发服务
npm run build    # 生产构建验证
npm run preview  # 预览构建产物
```

## 环境变量

默认 API 地址是：

```text
http://localhost:3000
```

如需覆盖，创建 `.env.local`：

```env
VITE_API_BASE=http://localhost:3000
```

## 目录结构

```text
frontend/
  index.html
  package.json
  postcss.config.js
  tailwind.config.js
  vite.config.js
  src/
    api/          # 后端接口封装
    components/   # 可复用组件，按业务模块分组
    router/       # Vue Router 路由定义
    stores/       # 轻量响应式状态
    utils/        # 展示转换和纯工具函数
    views/        # 页面级组件
    App.vue
    main.js
    styles.css    # Tailwind 入口和组件层样式
```

## 模块约定

- 页面放在 `src/views`，只负责页面编排和数据加载。
- 可复用 UI 和业务片段放在 `src/components/<module>`。
- 接口请求必须通过 `src/api` 封装，不在组件里直接拼接后端地址。
- 登录态放在 `src/stores/sessionStore.js`。
- 弹窗等 UI 状态放在 `src/stores/uiStore.js`。
- 展示文本转换放在 `src/utils`，避免散落在模板中。

## 样式规范

样式使用 Tailwind CSS。

- `src/styles.css` 必须包含 `@tailwind base/components/utilities`。
- 全局基础样式放在 `@layer base`。
- 业务语义类放在 `@layer components`，优先使用 `@apply` 组合 Tailwind 工具类。
- 少量复杂背景、特定响应式结构可以保留原生 CSS，但必须仍在 Tailwind layer 内。
- 不在组件里写大段重复 style。

## 当前页面

- `/`：产品首页
- `/app`：个人收藏后台
- `/users/:identifier`：用户公开收藏页（旧路径 `/u/:identifier` 会自动跳转）

## 开发登录

当前开发阶段使用邮箱登录弹窗：

```text
minor@example.com
```

正式微信扫码登录接入后，登录弹窗保留为入口，内部替换为微信扫码流程。
