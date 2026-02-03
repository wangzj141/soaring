const axios = require('axios');

async function runTest() {
  const BASE_URL = 'http://localhost:3001/api';
  let token = '';

  console.log('🧪 开始自动化测试：产品模块 CRUD...');

  try {
    // 1. 登录
    console.log('1. 正在登录管理员账号...');
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      username: 'admin',
      password: 'admin123'
    });
    token = loginRes.data.data.token;
    console.log('✅ 登录成功');

    // 2. 创建产品
    console.log('2. 正在创建测试产品...');
    const createRes = await axios.post(`${BASE_URL}/products`, 
      { name: '自动测试产品', description: '由测试脚本生成' },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ 创建成功:', createRes.data.message);

    // 3. 获取列表验证
    console.log('3. 正在验证列表显示...');
    const listRes = await axios.get(`${BASE_URL}/products`, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const testProduct = listRes.data.data.find(p => p.name === '自动测试产品');
    if (!testProduct) throw new Error('产品未在列表中找到');
    console.log('✅ 列表验证通过，产品 ID:', testProduct.id);

    // 4. 修改产品
    console.log('4. 正在修改产品信息...');
    const updateRes = await axios.put(`${BASE_URL}/products/${testProduct.id}`, 
      { name: '自动测试产品-已修改', description: '修改后的描述', status: '已完成' },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ 修改成功:', updateRes.data.message);

    // 5. 删除产品
    console.log('5. 正在删除测试产品...');
    const deleteRes = await axios.delete(`${BASE_URL}/products/${testProduct.id}`, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log('✅ 删除成功:', deleteRes.data.message);

    // 6. 最终验证
    console.log('6. 正在进行最终清理验证...');
    const finalListRes = await axios.get(`${BASE_URL}/products`, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (finalListRes.data.data.find(p => p.id === testProduct.id)) {
      throw new Error('产品删除失败，仍然存在于列表中');
    }
    console.log('✅ 最终验证通过，测试圆满结束！');

  } catch (error) {
    console.error('❌ 测试失败:');
    if (error.response) {
      console.error(`状态码: ${error.response.status}`);
      console.error('错误信息:', error.response.data);
    } else {
      console.error(error.message);
    }
    process.exit(1);
  }
}

runTest();
