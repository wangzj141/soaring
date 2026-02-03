#!/bin/bash

# API 服务器启动脚本
cd /Users/john/Documents/code/ai-test-2/project-admin

# 设置环境变量
export JWT_SECRET="your-secret-key-change-in-production"
export API_PORT=3001

# 使用 API 配置文件启动服务
cp api-package.json package.json.temp
cp api-tsconfig.json tsconfig.json.temp

# 创建临时的 server 启动脚本
cat > start-api-server.js << 'EOF'
const { execSync } = require('child_process');
const path = require('path');

// 设置 API 配置
const apiPackage = require('./api-package.json');
const apiTsConfig = require('./api-tsconfig.json');

// 启动 API 服务器
process.chdir('./src/server');
execSync('ts-node index.ts', { stdio: 'inherit' });
EOF

# 启动 API 服务器
echo "🚀 启动 API 服务器..."
node start-api-server.js
EOF

chmod +x api-start.sh