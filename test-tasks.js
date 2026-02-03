const axios = require('axios');

async function runTest() {
  const BASE_URL = 'http://localhost:3001/api';
  let token = '';

  console.log('🧪 开始自动化测试：任务模块 CRUD...');

  try {
    // 1. 登录
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'admin123'
    });
    token = loginRes.data.data.token;
    console.log('✅ 登录成功');

    // 2. 获取前置数据 (迭代 ID)
    const itersRes = await axios.get(`${BASE_URL}/iterations`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const iterationId = itersRes.data.data[0]?.id;
    if (!iterationId) throw new Error('没有可用迭代进行测试，请先创建迭代');

    // 3. 创建任务
    console.log('3. 正在创建测试任务...');
    const createRes = await axios.post(`${BASE_URL}/tasks`, 
      { 
        iteration_id: iterationId, 
        title: '自动测试任务-' + Date.now(), 
        estimated_hours: 8,
        due_date: '2024-12-31',
        priority: '高'
      },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ 任务创建成功');

    // 4. 获取列表验证
    const listRes = await axios.get(`${BASE_URL}/tasks`, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const testTask = listRes.data.data.find(t => t.title.startsWith('自动测试任务-'));
    if (!testTask) throw new Error('任务未在列表中找到');
    console.log('✅ 列表验证通过，任务 ID:', testTask.id);
    console.log('📊 工时:', testTask.estimated_hours, '截止日期:', testTask.due_date);

    // 5. 修改任务
    console.log('5. 正在修改任务...');
    await axios.put(`${BASE_URL}/tasks/${testTask.id}`, 
      { ...testTask, status: '进行中', estimated_hours: 12 },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ 任务修改成功');

    // 6. 删除任务
    console.log('6. 正在删除任务...');
    await axios.delete(`${BASE_URL}/tasks/${testTask.id}`, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ 任务删除成功');

    console.log('✅ 任务模块 CRUD 测试圆满结束！');

  } catch (error) {
    console.error('❌ 测试失败:', error.response?.data || error.message);
    process.exit(1);
  }
}

runTest();
