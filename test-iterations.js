const axios = require('axios');

async function runTest() {
  const BASE_URL = 'http://localhost:3001/api';
  let token = '';

  console.log('🧪 开始自动化测试：迭代模块...');

  try {
    // 1. 登录
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'admin123'
    });
    token = loginRes.data.data.token;
    console.log('✅ 登录成功');

    // 2. 获取产品 ID
    const productsRes = await axios.get(`${BASE_URL}/products`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const productId = productsRes.data.data[0]?.id;
    if (!productId) throw new Error('没有可用产品进行测试');
    console.log('✅ 找到测试产品 ID:', productId);

    // 3. 创建迭代 (发送字符串 ID)
    console.log('3. 正在尝试创建迭代 (字符串 ID)...');
    try {
      const createRes = await axios.post(`${BASE_URL}/iterations`, 
        { 
          product_id: productId.toString(), 
          name: '测试迭代-串-' + Date.now(), 
          start_date: '2024-01-01', 
          end_date: '2024-01-15' 
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log('✅ 迭代创建成功:', createRes.data.message);
    } catch (e) {
      console.error('❌ 迭代创建失败:', e.response?.data || e.message);
      throw e;
    }

  } catch (error) {
    process.exit(1);
  }
}

runTest();
