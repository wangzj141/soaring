const axios = require('axios');

async function runTest() {
  const BASE_URL = 'http://localhost:3001/api';
  let token = '';

  console.log('🧪 开始自动化测试：需求模块 CRUD...');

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

    // 3. 创建需求
    console.log('3. 正在创建测试需求...');
    const createRes = await axios.post(`${BASE_URL}/requirements`, 
      { 
        product_id: productId, 
        title: '自动测试需求-' + Date.now(), 
        description: '测试描述',
        priority: '高'
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ 需求创建成功');

    // 4. 获取列表验证
    const listRes = await axios.get(`${BASE_URL}/requirements`, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const testReq = listRes.data.data.find(r => r.title.startsWith('自动测试需求-'));
    if (!testReq) throw new Error('需求未在列表中找到');
    console.log('✅ 列表验证通过，需求 ID:', testReq.id);

    // 5. 修改需求
    console.log('5. 正在修改需求...');
    await axios.put(`${BASE_URL}/requirements/${testReq.id}`, 
      { title: testReq.title + '-已修改', status: '进行中', priority: '中' },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ 需求修改成功');

    // 6. 删除需求
    console.log('6. 正在删除需求...');
    await axios.delete(`${BASE_URL}/requirements/${testReq.id}`, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ 需求删除成功');

    console.log('✅ 需求模块 CRUD 测试圆满结束！');

  } catch (error) {
    console.error('❌ 测试失败:', error.response?.data || error.message);
    process.exit(1);
  }
}

runTest();
