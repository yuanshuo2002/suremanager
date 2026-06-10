# SureManager

项目管理与任务分配桌面应用程序，专为小型团队设计。

## 功能特性

### 核心功能
- **项目管理**：创建、编辑、跟踪项目进度
- **任务分配**：为团队成员分配和管理任务
- **员工管理**：维护团队成员信息和技能档案
- **需求管理**：管理产品需求并转换为开发任务
- **仪表盘**：实时查看项目统计和关键指标

### 任务管理
- 看板视图：直观的任务状态管理
- 列表视图：详细的任务信息展示
- 任务分配：支持多负责人分配
- 状态跟踪：待分配、进行中、审核中、已完成、已阻塞
- 优先级设置：低、中、高、紧急

### 项目跟踪
- 进度可视化：进度条显示项目完成度
- 预计完成日期：跟踪项目时间线
- 状态管理：规划中、进行中、暂停、已完成、已取消

### 需求管理
- 需求收集：从多个来源收集产品需求
- 需求分析：分类、优先级排序
- 需求转换：将需求转换为开发任务
- 验收标准：定义需求完成的标准

## 技术栈

- **前端**：React 18 + TypeScript
- **桌面框架**：Electron 33
- **数据库**：SQLite (better-sqlite3)
- **UI框架**：Tailwind CSS 4
- **构建工具**：Webpack 5
- **包管理**：npm

## 系统要求

- Windows 10/11 (64位)
- macOS 10.15+ (64位)
- Linux (Ubuntu 18.04+, CentOS 7+, etc.)

## 安装与运行

### 开发环境

1. **安装依赖**
   ```bash
   npm install
   ```

2. **启动开发服务器**
   ```bash
   npm run dev
   ```

3. **构建生产版本**
   ```bash
   npm run make
   ```

### 开发脚本

- `npm run dev` - 启动开发环境（同时启动前端和Electron）
- `npm run dev:renderer` - 只启动前端开发服务器
- `npm run dev:main` - 只编译Electron主进程
- `npm run build:renderer` - 构建前端
- `npm run build:main` - 编译Electron主进程
- `npm run package` - 打包应用程序
- `npm run make` - 生成安装包
- `npm run typecheck` - TypeScript类型检查

## 项目结构

```
SureManager/
├── electron/                  # Electron主进程代码
│   ├── main/                 # 主进程入口
│   └── preload/              # 预加载脚本
├── src/                      # React前端代码
│   ├── components/           # 通用组件
│   ├── pages/                # 页面组件
│   ├── services/             # 数据服务层
│   ├── types/                # TypeScript类型定义
│   └── styles/               # 样式文件
├── database/                 # 数据库相关
│   └── schema.sql            # 数据库结构
├── assets/                   # 静态资源
├── dist/                     # 构建输出
└── package.json              # 项目配置
```

## 数据库

应用程序使用SQLite数据库存储所有数据。数据库文件位于：
- Windows: `%APPDATA%/suremanager/suremanager.db`
- macOS: `~/Library/Application Support/suremanager/suremanager.db`
- Linux: `~/.config/suremanager/suremanager.db`

### 数据库表结构

- `employees` - 员工信息
- `projects` - 项目信息
- `tasks` - 任务信息
- `task_assignments` - 任务分配关系
- `product_requirements` - 产品需求
- `task_requirements` - 任务需求关联
- `progress_history` - 进度历史记录
- `task_comments` - 任务评论

## 配置

### 环境变量

创建 `.env` 文件配置环境变量：

```env
NODE_ENV=development
```

### 应用配置

应用程序配置通过 `package.json` 中的 `config.forge` 部分管理。

## 开发指南

### 添加新页面

1. 在 `src/pages/` 目录创建新页面组件
2. 在 `src/App.tsx` 中添加路由
3. 在 `src/components/Layout/index.tsx` 中添加菜单项

### 添加新服务

1. 在 `src/services/` 目录创建新服务类
2. 实现CRUD操作
3. 在页面组件中调用服务

### 数据库迁移

1. 修改 `database/schema.sql` 文件
2. 应用程序启动时会自动执行迁移

## 构建与发布

### Windows

```bash
npm run make
```

生成的安装包位于 `out/make/squirrel.windows/` 目录。

### macOS

```bash
npm run make
```

生成的DMG文件位于 `out/make/` 目录。

### Linux

```bash
npm run make
```

生成的DEB/RPM文件位于 `out/make/` 目录。

## 故障排除

### 常见问题

1. **数据库连接失败**
   - 检查数据库文件权限
   - 确保SQLite依赖正确安装

2. **构建失败**
   - 清除 `node_modules` 和 `dist` 目录
   - 重新运行 `npm install`

3. **TypeScript错误**
   - 运行 `npm run typecheck` 查看详细错误
   - 确保所有依赖类型定义正确

### 日志

应用程序日志位于：
- Windows: `%APPDATA%/suremanager/logs/`
- macOS: `~/Library/Logs/suremanager/`
- Linux: `~/.config/suremanager/logs/`

## 贡献指南

1. Fork项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建Pull Request

## 许可证

本项目采用 ISC 许可证。

## 联系方式

如有问题或建议，请通过以下方式联系：
- 提交Issue
- 发送邮件至项目维护者

## 更新日志

### v1.0.0 (2026-06-09)
- 初始版本发布
- 基础项目管理功能
- 任务分配和跟踪
- 员工管理
- 需求管理
- 仪表盘统计