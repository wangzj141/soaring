#!/bin/bash

# 设置环境变量
export JWT_SECRET="your-secret-key-change-in-production"
export API_PORT=3001

# 安装依赖（如果需要）
if [ ! -d "node_modules" ]; then
    npm install
fi

# 启动后端 API 服务
npm run dev