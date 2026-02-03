const axios = require('axios');

async function runTest() {
  const BASE_URL = 'http://localhost:3001/api';
  let token = '';

  console.log('🧪 开始自动化测试：缺陷模块 (含迭代关联)...');

  try {
    // 1. 登录
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'admin123'
    });
    token = loginRes.data.data.token;
    console.log('✅ 登录成功');

    // 2. 获取前置数据 (产品和迭代)
    const prodsRes = await axios.get(`${BASE_URL}/products`, { headers: { Authorization: `Bearer ${token}` } });
    const productId = prodsRes.data.data[0]?.id;
    
    const itersRes = await axios.get(`${BASE_URL}/iterations`, { headers: { Authorization: `Bearer ${token}` } });
    const iterationId = itersRes.data.data[0]?.id;

    if (!productId || !iterationId) throw new Error('测试前置数据不足，请确保已创建产品和迭代');

    // 3. 创建缺陷
    console.log('3. 正在报告新缺陷...');
    const createRes = await axios.post(`${BASE_URL}/bugs`, 
      { 
        product_id: productId, 
        iteration_id: iterationId,
        title: '自动测试 Bug-' + Date.now(), 
        description: '发现于 UI 渲染阶段',
        severity: '严重'
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ 缺陷创建成功');

    // 4. 获取列表验证关联
    const listRes = await axios.get(`${BASE_URL}/bugs`, { headers: { Authorization: `Bearer ${token}` } });
    const testBug = listRes.data.data.find(b => b.title.startsWith('自动测试 Bug-'));
    if (!testBug || !testBug.iteration_name) throw new Error('缺陷未正确关联迭代信息');
    console.log('✅ 关联验证通过，关联迭代:', testBug.iteration_name);

    // 5. 修改缺陷状态
    console.log('5. 正在处理缺陷...');
    await axios.put(`${BASE_URL}/bugs/${testBug.id}`, 
      { ...testBug, status: '修复中' },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ 缺陷更新为：修复中');

    // 6. 删除缺陷 (测试权限)
    console.log('6. 正在删除测试数据...');
    await axios.delete(`${BASE_URL}/bugs/${testBug.id}`, { headers: { Authorization: `Bearer ${token}` } });
    console.log('✅ 缺陷删除成功');

    console.log('✅ 缺陷模块业务测试圆满结束！');

  } catch (error) {
    console.error('❌ 测试失败:', error.response?.data || error.message);
    process.exit(1);
  }
}

runTest();
