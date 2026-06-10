# SureManager Web 部署指南

## 本地开发

### 1. 安装依赖

```bash
# 安装前端依赖
npm install

# 安装后端依赖
cd server
npm install
cd ..
```

### 2. 启动开发服务器

```bash
# 终端 1: 启动后端 API 服务器
npm run server:dev

# 终端 2: 启动前端开发服务器
npm run web:dev
```

访问 http://localhost:3000

## 部署到云服务器

### 前置条件
- 云服务器（Linux，推荐 Ubuntu 20.04+）
- Node.js 18+
- Nginx（可选，用于反向代理）

### 步骤 1: 上传代码到服务器

```bash
# 在本地打包需要上传的文件
scp -r ./server user@your-server:/path/to/suremanager/
scp -r ./src/services/api.ts user@your-server:/path/to/suremanager/src/services/
scp ./package.json user@your-server:/path/to/suremanager/
scp ./webpack.renderer.config.js user@your-server:/path/to/suremanager/
```

### 步骤 2: 在服务器上安装依赖

```bash
cd /path/to/suremanager

# 安装后端依赖
cd server
npm install --production

# 安装前端依赖
cd ..
npm install
```

### 步骤 3: 配置环境变量

```bash
cd server
cp .env.example .env
nano .env  # 编辑配置
```

主要配置项：
- `PORT`: 服务器端口（默认 3001）
- `DB_PATH`: 数据库文件路径
- `JWT_SECRET`: JWT 密钥（生产环境务必修改）

### 步骤 4: 启动服务器

#### 方式 A: 直接运行（测试用）

```bash
cd server
PORT=3001 DB_PATH=./data/suremanager.db npm start
```

#### 方式 B: PM2 进程管理（推荐）

```bash
# 安装 PM2
npm install -g pm2

# 创建 ecosystem 配置
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'suremanager-api',
    script: 'dist/index.js',
    cwd: './server',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 3001,
      DB_PATH: './data/suremanager.db'
    }
  }]
};
EOF

# 启动
pm2 start ecosystem.config.js
pm2 save

# 设置开机自启
pm2 startup
```

### 步骤 5: 配置 Nginx 反向代理

```bash
sudo nano /etc/nginx/sites-available/suremanager
```

写入以下配置：

```nginx
server {
    listen 80;
    server_name your-domain.com;  # 替换为你的域名或 IP

    # API 反向代理
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # 前端静态文件
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

启用配置：

```bash
sudo ln -s /etc/nginx/sites-available/suremanager /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 步骤 6: 构建并部署前端

```bash
# 构建前端
npm run web:build

# 将 dist/renderer 目录移动到服务器
# 并配置 Nginx 指向该目录
```

## HTTPS 配置（推荐）

使用 Let's Encrypt 免费证书：

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

## 数据库初始化

首次启动时，数据库和表结构会自动创建。

如需手动初始化：

```bash
cd server
sqlite3 ./data/suremanager.db < ../database/schema.sql
```

## 常见问题

### 1. 端口被占用

```bash
# 查看端口占用
lsof -i :3001

# 杀死进程
kill -9 <PID>
```

### 2. 数据库权限问题

```bash
mkdir -p ./data
chmod 777 ./data
```

### 3. 查看日志

```bash
# PM2 日志
pm2 logs suremanager-api

# Nginx 日志
tail -f /var/log/nginx/error.log
```

## 更新部署

```bash
# 拉取新代码
git pull

# 重新安装依赖
cd server && npm install && cd ..
npm install

# 重新构建前端
npm run web:build

# 重启服务
pm2 restart suremanager-api
```
