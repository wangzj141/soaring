import express from 'express'
import cors from 'cors'
import jwt from 'jsonwebtoken'
import { database, User } from './database'

const app = express()
const PORT = process.env.API_PORT || 3001
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'

app.use(cors())
app.use(express.json())

// 登录接口
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: '用户名和密码不能为空' 
      })
    }

    const user = await database.findUserByUsername(username)
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: '用户名或密码错误' 
      })
    }

    const isValidPassword = await database.validatePassword(password, user.password)
    
    if (!isValidPassword) {
      return res.status(401).json({ 
        success: false, 
        message: '用户名或密码错误' 
      })
    }

    // 更新最后登录时间
    await database.updateUserLastLogin(user.id!)

    // 生成 JWT token
    const token = jwt.sign(
      { 
        id: user.id, 
        username: user.username, 
        name: user.name, 
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    )

    res.json({
      success: true,
      message: '登录成功',
      data: {
        user: {
          id: user.id,
          name: user.name,
          username: user.username,
          email: user.email,
          role: user.role,
          status: user.status
        },
        token
      }
    })
  } catch (error) {
    console.error('Login error:', error)
    res.status(500).json({ 
      success: false, 
      message: '服务器内部错误' 
    })
  }
})

// 验证 token 中间件
const authenticateToken = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: '访问令牌缺失' 
    })
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      return res.status(403).json({ 
        success: false, 
        message: '访问令牌无效或已过期' 
      })
    }
    req.user = user
    next()
  })
}

// 获取所有用户
app.get('/api/users', authenticateToken, async (req, res) => {
  try {
    const users = await database.getAllUsers()
    res.json({
      success: true,
      data: users
    })
  } catch (error) {
    console.error('Get users error:', error)
    res.status(500).json({ 
      success: false, 
      message: '服务器内部错误' 
    })
  }
})

// 创建用户
app.post('/api/users', authenticateToken, async (req, res) => {
  try {
    const { name, username, password, email, role = '开发工程师' } = req.body

    if (!name || !username || !password || !email) {
      return res.status(400).json({ 
        success: false, 
        message: '请填写完整的用户信息' 
      })
    }

    const userId = await database.createUser({
      name,
      username,
      password,
      email,
      role,
      status: '活跃',
      join_date: new Date().toISOString().split('T')[0]
    })

    res.json({
      success: true,
      message: '用户创建成功',
      data: { id: userId }
    })
  } catch (error: any) {
    console.error('Create user error:', error)
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(400).json({ 
        success: false, 
        message: '用户名已存在' 
      })
    } else {
      res.status(500).json({ 
        success: false, 
        message: '服务器内部错误' 
      })
    }
  }
})

  // 验证 token
app.get('/api/auth/verify', authenticateToken, (req, res) => {
  res.json({
    success: true,
    data: { user: req.user }
  })
})

// 更新用户
app.put('/api/users/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10)
    const { name, username, email, role, status } = req.body
    const updated = await database.updateUser({ id, name, username, email, role, status })
    res.json({ success: true, data: { id } })
  } catch (err) {
    console.error('Update user error:', err)
    res.status(500).json({ success: false, message: '服务器内部错误' })
  }
})

// 删除用户
app.delete('/api/users/:id', authenticateToken, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10)
    await database.deleteUser(id)
    res.json({ success: true })
  } catch (err) {
    console.error('Delete user error:', err)
    res.status(500).json({ success: false, message: '服务器内部错误' })
  }
})

app.listen(PORT, () => {
  console.log(`🚀 API 服务器运行在端口 ${PORT}`)
  console.log(`📋 API 文档: http://localhost:${PORT}/api`)
  console.log(`🔑 超级管理员账号: admin / admin123`)
})

export default app
