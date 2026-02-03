const { execSync } = require('child_process');
const path = require('path');

// 设置 API 配置
const apiPackage = require('./api-package.json');
const apiTsConfig = require('./api-tsconfig.json');

// 启动 API 服务器
process.chdir('./src/server');
execSync('ts-node index.ts', { stdio: 'inherit' });
