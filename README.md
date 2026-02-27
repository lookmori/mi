# MinIO 文件管理器

一个基于 Next.js 和 Tailwind CSS 的 MinIO 文件管理系统，支持文件上传、下载、删除和列表展示。

## 功能特性

- 🔐 用户登录验证（用户名：lookmori，密码：lookmori）
- 📤 文件上传到 MinIO
- 📥 文件下载
- 🗑️ 文件删除
- 📋 文件列表展示
- 🎨 美观的 UI 界面

## 技术栈

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- MinIO SDK
- Jose (JWT)
- Lucide React (图标)

## 安装步骤

1. 安装依赖：
```bash
npm install
```

2. 配置环境变量：

编辑 `.env.local` 文件，填入你的 MinIO 服务器信息：

```env
MINIO_ENDPOINT=your-minio-server.com
MINIO_PORT=9000
MINIO_USE_SSL=true
MINIO_ACCESS_KEY=your-access-key
MINIO_SECRET_KEY=your-secret-key
MINIO_BUCKET=files
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
```

3. 确保 MinIO 服务器上已创建对应的 bucket（默认为 `files`）

4. 启动开发服务器：
```bash
npm run dev
```

5. 访问 http://localhost:3000

## 登录信息

- 用户名：`lookmori`
- 密码：`lookmori`

## 生产部署

```bash
npm run build
npm start
```

## 注意事项

- 请确保 MinIO 服务器可访问
- 生产环境请修改 JWT_SECRET
- 建议配置 HTTPS
- 根据需要调整文件大小限制

## 项目结构

```
├── app/
│   ├── api/          # API 路由
│   ├── dashboard/    # 仪表板页面
│   ├── login/        # 登录页面
│   └── layout.tsx    # 根布局
├── components/       # React 组件
├── lib/             # 工具函数
└── middleware.ts    # 路由中间件
```
