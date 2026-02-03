const express = require('express')
const cors = require('cors')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')
const sqlite3 = require('sqlite3')
const { promisify } = require('util')
const OSS = require('ali-oss')
const multer = require('multer')
const upload = multer({ storage: multer.memoryStorage() })

const app = express()
const PORT = process.env.API_PORT || 3001
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production'

app.use(cors())
app.use(express.json())

// 数据库连接
class Database {
  constructor() {
    this.db = new sqlite3.Database('project_admin.db')
    this.init()
  }

  async init() {
    const run = promisify(this.db.run.bind(this.db))

    // 1. 用户表
    await run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        email TEXT,
        role TEXT NOT NULL DEFAULT '开发工程师',
        join_date TEXT NOT NULL,
        last_login TEXT
      )
    `)

    // 2. 操作日志表
    await run(`
      CREATE TABLE IF NOT EXISTS activities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        product_id INTEGER,
        module TEXT,
        target_id INTEGER,
        action TEXT,
        content TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `)
    try { await run('ALTER TABLE activities ADD COLUMN product_id INTEGER'); } catch (e) { }

    // 3. 产品表
    await run(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        owner_id INTEGER,
        status TEXT DEFAULT '进行中',
        is_deleted INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(owner_id) REFERENCES users(id)
      )
    `)

    // 3b. 产品成员表
    await run(`
      CREATE TABLE IF NOT EXISTS product_members (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        user_id INTEGER NOT NULL,
        FOREIGN KEY(product_id) REFERENCES products(id),
        FOREIGN KEY(user_id) REFERENCES users(id)
      )
    `)

    // 4. 需求表
    await run(`
      CREATE TABLE IF NOT EXISTS requirements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        iteration_id INTEGER,
        title TEXT NOT NULL,
        description TEXT,
        creator_id INTEGER,
        status TEXT DEFAULT '规划中',
        priority TEXT DEFAULT '中',
        is_deleted INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(product_id) REFERENCES products(id),
        FOREIGN KEY(creator_id) REFERENCES users(id)
      )
    `)

    // 5. 迭代表
    await run(`
      CREATE TABLE IF NOT EXISTS iterations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        start_date TEXT,
        end_date TEXT,
        status TEXT DEFAULT '未开始',
        is_deleted INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(product_id) REFERENCES products(id)
      )
    `)

    // 6. 任务表
    await run(`
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        requirement_id INTEGER,
        iteration_id INTEGER,
        title TEXT NOT NULL,
        description TEXT,
        assignee_id INTEGER,
        status TEXT DEFAULT '待处理',
        priority TEXT DEFAULT '中',
        estimated_hours INTEGER,
        planned_completion_date TEXT,
        due_date TEXT,
        is_deleted INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(requirement_id) REFERENCES requirements(id),
        FOREIGN KEY(iteration_id) REFERENCES iterations(id),
        FOREIGN KEY(assignee_id) REFERENCES users(id)
      )
    `)

    // 7. 缺陷表
    await run(`
      CREATE TABLE IF NOT EXISTS bugs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        iteration_id INTEGER,
        title TEXT NOT NULL,
        description TEXT,
        steps TEXT,
        severity TEXT DEFAULT '一般',
        priority TEXT DEFAULT '中',
        assignee_id INTEGER,
        creator_id INTEGER,
        status TEXT DEFAULT '待处理',
        status_updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        is_deleted INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(product_id) REFERENCES products(id),
        FOREIGN KEY(iteration_id) REFERENCES iterations(id),
        FOREIGN KEY(assignee_id) REFERENCES users(id),
        FOREIGN KEY(creator_id) REFERENCES users(id)
      )
    `)
    try { await run('ALTER TABLE bugs ADD COLUMN status_updated_at DATETIME DEFAULT CURRENT_TIMESTAMP'); } catch (e) { }
    try { await run('ALTER TABLE tasks ADD COLUMN planned_completion_date TEXT'); } catch (e) { }
    try { await run('ALTER TABLE bugs ADD COLUMN attachments TEXT'); } catch (e) { }
    try { await run('ALTER TABLE bugs ADD COLUMN estimated_hours REAL DEFAULT 0'); } catch (e) { }
    try { await run('ALTER TABLE bugs ADD COLUMN planned_completion_date TEXT'); } catch (e) { }

    // 8. 任务变更申请表
    await run(`
      CREATE TABLE IF NOT EXISTS task_change_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        requester_id INTEGER NOT NULL,
        field_name TEXT NOT NULL,
        old_value TEXT,
        new_value TEXT,
        reason TEXT NOT NULL,
        status TEXT DEFAULT '待审批',
        reviewer_id INTEGER,
        reviewed_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(task_id) REFERENCES tasks(id),
        FOREIGN KEY(requester_id) REFERENCES users(id),
        FOREIGN KEY(reviewer_id) REFERENCES users(id)
      )
    `)
    // 9. 系统设置表
    await run(`
      CREATE TABLE IF NOT EXISTS system_settings (
        key TEXT PRIMARY KEY,
        value TEXT
      )
    `)

    // 初始化超级管理员
    const adminPassword = await bcrypt.hash('admin123', 10)
    await run(`
      INSERT OR IGNORE INTO users (name, username, password, email, role, join_date)
      VALUES ('超级管理员', 'admin', ?, 'admin@example.com', '管理员', datetime('now'))
    `, [adminPassword])

    // 补丁：处理旧数据库 schema 变更
    try { await run('ALTER TABLE users ADD COLUMN email TEXT'); } catch (e) { }
    // 尝试删除 status 字段 (如果 sqlite 版本支持)
    try { await run('ALTER TABLE users DROP COLUMN status'); } catch (e) { }

    // 初始化示例产品
    await run(`
      INSERT OR IGNORE INTO products (id, name, description, status)
      VALUES (1, '演示产品', '这是一个全功能演示项目', '进行中')
    `)

    console.log('✅ 数据库初始化及示例数据加载完成')
  }

  // --- 通用数据库操作辅助 ---
  runQuery(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function (err) {
        if (err) {
          console.error('SQL Error:', err.message, 'SQL:', sql);
          reject(err);
        }
        else resolve({ lastID: this.lastID, changes: this.changes })
      })
    })
  }

  // --- 用户模块 ---
  async findUserByUsername(username) {
    const get = promisify(this.db.get.bind(this.db))
    return get('SELECT * FROM users WHERE username = ?', [username])
  }

  async getAllUsers() {
    const all = promisify(this.db.all.bind(this.db))
    return all('SELECT id, name, username, email, role, join_date, last_login FROM users')
  }

  async updateUserLastLogin(userId) {
    return this.runQuery('UPDATE users SET last_login = datetime("now") WHERE id = ?', [userId])
  }

  async updateUser(id, user) {
    return this.runQuery('UPDATE users SET name = ?, username = ?, email = ?, role = ? WHERE id = ?',
      [user.name, user.username, user.email || '', user.role, id])
  }

  async createUser(u) {
    const hash = await bcrypt.hash(u.password, 10)
    const all = promisify(this.db.all.bind(this.db))
    const columns = await all("PRAGMA table_info(users)")
    const columnNames = columns.map(c => c.name)

    const data = {
      name: u.name,
      username: u.username,
      password: hash,
      role: u.role || '开发工程师',
      join_date: new Date().toISOString().slice(0, 19).replace('T', ' ')
    }

    if (columnNames.includes('email')) data.email = u.email || ''
    if (columnNames.includes('status')) data.status = '活跃'

    const keys = Object.keys(data)
    const placeholders = keys.map(() => '?').join(', ')
    const sql = `INSERT INTO users (${keys.join(', ')}) VALUES (${placeholders})`

    return this.runQuery(sql, Object.values(data))
  }

  async resetUserPassword(id, newPassword) {
    const hash = await bcrypt.hash(newPassword, 10)
    return this.runQuery('UPDATE users SET password = ? WHERE id = ?', [hash, id])
  }

  async deleteUser(id) {
    // Delete from product_members too
    await this.runQuery('DELETE FROM product_members WHERE user_id = ?', [id])
    return this.runQuery('DELETE FROM users WHERE id = ?', [id])
  }

  async getProductMemberStats(productId) {
    const all = promisify(this.db.all.bind(this.db))
    // Get all users who are members of this product
    const members = await all(`
      SELECT u.id, u.name, u.role, u.last_login
      FROM users u
      JOIN product_members pm ON u.id = pm.user_id
      WHERE pm.product_id = ?
    `, [productId])

    // For each member, get task and bug stats for THIS product
    const result = []
    for (const m of members) {
      const taskStats = await all(`
        SELECT t.status, COUNT(*) as count, SUM(t.estimated_hours) as total_hours
        FROM tasks t
        LEFT JOIN requirements r ON t.requirement_id = r.id
        LEFT JOIN iterations i ON t.iteration_id = i.id
        WHERE t.assignee_id = ? 
        AND (r.product_id = ? OR i.product_id = ? OR (t.requirement_id IS NULL AND t.iteration_id IS NULL))
        AND t.is_deleted = 0
        GROUP BY t.status
      `, [m.id, productId, productId])

      const bugStats = await all(`
        SELECT status, COUNT(*) as count, SUM(estimated_hours) as total_hours
        FROM bugs
        WHERE assignee_id = ? AND product_id = ? AND is_deleted = 0
        GROUP BY status
      `, [m.id, productId])

      result.push({
        ...m,
        taskStats: taskStats || [],
        bugStats: bugStats || []
      })
    }
    return result
  }

  // --- 日志模块 ---
  async logActivity(user_id, module, target_id, action, content, product_id = null) {
    return this.runQuery(
      'INSERT INTO activities (user_id, module, target_id, action, content, product_id) VALUES (?, ?, ?, ?, ?, ?)',
      [user_id, module, target_id, action, content, product_id]
    )
  }

  async getActivities(params = {}) {
    const { module, target_id, product_id } = params
    const all = promisify(this.db.all.bind(this.db))
    let sql = 'SELECT a.*, u.name as user_name FROM activities a LEFT JOIN users u ON a.user_id = u.id'
    const queryParams = []
    const conditions = []

    if (module) { conditions.push('a.module = ?'); queryParams.push(module); }
    if (target_id) { conditions.push('a.target_id = ?'); queryParams.push(target_id); }
    if (product_id) { conditions.push('a.product_id = ?'); queryParams.push(product_id); }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ')
    }

    return all(`${sql} ORDER BY a.created_at DESC LIMIT 50`, queryParams)
  }

  // --- 产品模块 ---
  async getAllProducts() {
    const all = promisify(this.db.all.bind(this.db))
    return all(`
      SELECT p.*, u.name as owner_name,
        (SELECT COUNT(*) FROM requirements WHERE product_id = p.id AND is_deleted = 0) as total_reqs,
        (SELECT COUNT(*) FROM requirements WHERE product_id = p.id AND status = '已上线' AND is_deleted = 0) as completed_reqs,
        (SELECT COUNT(DISTINCT user_id) FROM product_members WHERE product_id = p.id) as formal_members,
        (SELECT name FROM iterations WHERE product_id = p.id AND status = '进行中' AND is_deleted = 0 LIMIT 1) as active_iteration_name,
        (SELECT GROUP_CONCAT(user_id) FROM product_members WHERE product_id = p.id) as member_ids
      FROM products p 
      LEFT JOIN users u ON p.owner_id = u.id
      WHERE p.is_deleted = 0 
      ORDER BY p.created_at DESC
    `)
  }

  async createProduct(p) {
    const r = await this.runQuery('INSERT INTO products (name, description, owner_id, status) VALUES (?, ?, ?, ?)',
      [p.name, p.description, p.owner_id, p.status || '进行中'])

    if (p.member_ids && Array.isArray(p.member_ids)) {
      for (const uid of p.member_ids) {
        await this.runQuery('INSERT INTO product_members (product_id, user_id) VALUES (?, ?)', [r.lastID, uid])
      }
    }
    return r
  }

  async updateProduct(id, p) {
    await this.runQuery('UPDATE products SET name = ?, description = ?, status = ?, owner_id = ? WHERE id = ?',
      [p.name, p.description, p.status, p.owner_id, id])

    if (p.member_ids && Array.isArray(p.member_ids)) {
      await this.runQuery('DELETE FROM product_members WHERE product_id = ?', [id])
      for (const uid of p.member_ids) {
        await this.runQuery('INSERT INTO product_members (product_id, user_id) VALUES (?, ?)', [id, uid])
      }
    }
  }

  async deleteProduct(id) {
    return this.runQuery('UPDATE products SET is_deleted = 1 WHERE id = ?', [id])
  }

  // --- 需求模块 ---
  async getAllRequirements(productId, iterationId, unassigned) {
    const all = promisify(this.db.all.bind(this.db))
    let sql = `
      SELECT r.*, p.name as product_name, i.name as iteration_name, u.name as creator_name,
        (SELECT COUNT(*) FROM tasks WHERE requirement_id = r.id AND is_deleted = 0) as total_tasks,
        (SELECT COUNT(*) FROM tasks WHERE requirement_id = r.id AND status = '已完成' AND is_deleted = 0) as completed_tasks
      FROM requirements r 
      LEFT JOIN products p ON r.product_id = p.id 
      LEFT JOIN iterations i ON r.iteration_id = i.id
      LEFT JOIN users u ON r.creator_id = u.id
      WHERE r.is_deleted = 0
    `
    const params = []
    if (productId) { sql += ' AND r.product_id = ?'; params.push(productId); }
    if (iterationId) { sql += ' AND r.iteration_id = ?'; params.push(iterationId); }
    if (unassigned === 'true') { sql += ' AND r.iteration_id IS NULL'; }
    return all(`${sql} ORDER BY r.created_at DESC`, params)
  }

  async createRequirement(r) {
    return this.runQuery('INSERT INTO requirements (product_id, iteration_id, title, description, creator_id, status, priority) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [r.product_id, r.iteration_id || null, r.title, r.description, r.creator_id, r.status || '规划中', r.priority || '中'])
  }

  async updateRequirement(id, r) {
    const sets = []
    const params = []
    if (r.title !== undefined) { sets.push('title = ?'); params.push(r.title); }
    if (r.description !== undefined) { sets.push('description = ?'); params.push(r.description); }
    if (r.status !== undefined) { sets.push('status = ?'); params.push(r.status); }
    if (r.priority !== undefined) { sets.push('priority = ?'); params.push(r.priority); }
    if (r.iteration_id !== undefined) { sets.push('iteration_id = ?'); params.push(r.iteration_id); }
    if (sets.length === 0) return
    params.push(id)
    return this.runQuery(`UPDATE requirements SET ${sets.join(', ')} WHERE id = ? `, params)
  }

  async deleteRequirement(id) {
    return this.runQuery('UPDATE requirements SET is_deleted = 1 WHERE id = ?', [id])
  }

  // --- 迭代模块 ---
  async getAllIterations(productId) {
    const all = promisify(this.db.all.bind(this.db))
    let sql = `
      SELECT i.*, p.name as product_name,
      ((SELECT IFNULL(SUM(estimated_hours), 0) FROM tasks WHERE iteration_id = i.id AND is_deleted = 0) + 
       (SELECT IFNULL(SUM(estimated_hours), 0) FROM bugs WHERE iteration_id = i.id AND is_deleted = 0)) as total_hours,
      ((SELECT IFNULL(SUM(estimated_hours), 0) FROM tasks WHERE iteration_id = i.id AND status = '已完成' AND is_deleted = 0) +
       (SELECT IFNULL(SUM(estimated_hours), 0) FROM bugs WHERE iteration_id = i.id AND status = '已关闭' AND is_deleted = 0)) as completed_hours
      FROM iterations i 
      LEFT JOIN products p ON i.product_id = p.id 
      WHERE i.is_deleted = 0
      `
    const params = []
    if (productId) { sql += ' AND i.product_id = ?'; params.push(productId); }
    return all(`${sql} ORDER BY i.created_at DESC`, params)
  }

  async createIteration(i) {
    return this.runQuery('INSERT INTO iterations (product_id, name, start_date, end_date, status) VALUES (?, ?, ?, ?, ?)',
      [i.product_id, i.name, i.start_date, i.end_date, i.status || '未开始'])
  }

  async updateIteration(id, i) {
    const sets = []
    const params = []
    if (i.name !== undefined) { sets.push('name = ?'); params.push(i.name); }
    if (i.start_date !== undefined) { sets.push('start_date = ?'); params.push(i.start_date); }
    if (i.end_date !== undefined) { sets.push('end_date = ?'); params.push(i.end_date); }
    if (i.status !== undefined) { sets.push('status = ?'); params.push(i.status); }
    if (sets.length === 0) return
    params.push(id)
    return this.runQuery(`UPDATE iterations SET ${sets.join(', ')} WHERE id = ? `, params)
  }

  async deleteIteration(id) {
    return this.runQuery('UPDATE iterations SET is_deleted = 1 WHERE id = ?', [id])
  }

  // --- 任务模块 ---
  async getAllTasks(iterationId, assigneeId, unassigned, productId) {
    const all = promisify(this.db.all.bind(this.db))
    let sql = `
      SELECT t.*, u.name as assignee_name, r.title as requirement_title,
             p.id as product_id, p.name as product_name,
             CASE WHEN t.planned_completion_date < date('now') AND t.status != '已完成' THEN 1 ELSE 0 END as is_delayed
      FROM tasks t 
      LEFT JOIN users u ON t.assignee_id = u.id 
      LEFT JOIN requirements r ON t.requirement_id = r.id 
      LEFT JOIN iterations i ON t.iteration_id = i.id
      LEFT JOIN products p ON (r.product_id = p.id OR i.product_id = p.id)
      WHERE t.is_deleted = 0
      `
    const params = []
    if (iterationId) { sql += ' AND t.iteration_id = ?'; params.push(iterationId); }
    if (assigneeId) { sql += ' AND t.assignee_id = ?'; params.push(assigneeId); }
    if (unassigned === 'true') { sql += ' AND t.iteration_id IS NULL'; }
    if (productId) { sql += ' AND (r.product_id = ? OR i.product_id = ?)'; params.push(productId, productId); }
    return all(`${sql} ORDER BY t.created_at DESC`, params)
  }

  async createTask(t) {
    const r = await this.runQuery('INSERT INTO tasks (requirement_id, iteration_id, title, description, assignee_id, status, priority, estimated_hours, planned_completion_date, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [t.requirement_id, t.iteration_id, t.title, t.description, t.assignee_id, t.status || '待处理', t.priority || '中', t.estimated_hours, t.planned_completion_date, t.due_date])
    if (t.requirement_id) await this.syncRequirementStatus(t.requirement_id)
    return r
  }

  async updateTask(id, t) {
    const sets = []
    const params = []
    if (t.title !== undefined) { sets.push('title = ?'); params.push(t.title); }
    if (t.description !== undefined) { sets.push('description = ?'); params.push(t.description); }
    if (t.status !== undefined) { sets.push('status = ?'); params.push(t.status); }
    if (t.priority !== undefined) { sets.push('priority = ?'); params.push(t.priority); }
    if (t.estimated_hours !== undefined) { sets.push('estimated_hours = ?'); params.push(t.estimated_hours); }
    if (t.planned_completion_date !== undefined) { sets.push('planned_completion_date = ?'); params.push(t.planned_completion_date); }
    if (t.due_date !== undefined) { sets.push('due_date = ?'); params.push(t.due_date); }
    if (t.assignee_id !== undefined) { sets.push('assignee_id = ?'); params.push(t.assignee_id); }
    if (t.iteration_id !== undefined) { sets.push('iteration_id = ?'); params.push(t.iteration_id); }
    if (sets.length === 0) return
    params.push(id)
    await this.runQuery(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ? `, params)

    // Sync Requirement Status
    const get = promisify(this.db.get.bind(this.db))
    const task = await get('SELECT requirement_id FROM tasks WHERE id = ?', [id])
    if (task && task.requirement_id) {
      await this.syncRequirementStatus(task.requirement_id)
    }
  }

  async deleteTask(id) {
    const get = promisify(this.db.get.bind(this.db))
    const task = await get('SELECT requirement_id FROM tasks WHERE id = ?', [id])
    await this.runQuery('UPDATE tasks SET is_deleted = 1 WHERE id = ?', [id])
    if (task && task.requirement_id) {
      await this.syncRequirementStatus(task.requirement_id)
    }
  }

  // --- 缺陷模块 ---
  async getAllBugs(productId, assigneeId, unassigned, iterationId) {
    const all = promisify(this.db.all.bind(this.db))
    let sql = `
      SELECT b.*, p.name as product_name, i.name as iteration_name,
             ua.name as assignee_name, uc.name as creator_name,
             CASE WHEN b.planned_completion_date < date('now') AND b.status NOT IN ('已解决', '已关闭', '已拒绝') THEN 1 ELSE 0 END as is_delayed
      FROM bugs b
      LEFT JOIN products p ON b.product_id = p.id
      LEFT JOIN iterations i ON b.iteration_id = i.id
      LEFT JOIN users ua ON b.assignee_id = ua.id
      LEFT JOIN users uc ON b.creator_id = uc.id
      WHERE b.is_deleted = 0
    `
    const params = []
    if (productId) { sql += ' AND b.product_id = ?'; params.push(productId); }
    if (assigneeId) { sql += ' AND b.assignee_id = ?'; params.push(assigneeId); }
    if (iterationId) { sql += ' AND b.iteration_id = ?'; params.push(iterationId); }
    if (unassigned === 'true') { sql += ' AND b.iteration_id IS NULL'; }
    return all(`${sql} ORDER BY b.created_at DESC`, params)
  }

  async createBug(b) {
    return this.runQuery('INSERT INTO bugs (product_id, iteration_id, title, description, steps, severity, priority, assignee_id, creator_id, status, attachments, estimated_hours, planned_completion_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [b.product_id, b.iteration_id, b.title, b.description, b.steps, b.severity || '一般', b.priority || '中', b.assignee_id, b.creator_id, b.status || '待处理', b.attachments, b.estimated_hours || 0, b.planned_completion_date])
  }

  async updateBug(id, b) {
    const sets = []
    const params = []
    if (b.title !== undefined) { sets.push('title = ?'); params.push(b.title); }
    if (b.description !== undefined) { sets.push('description = ?'); params.push(b.description); }
    if (b.severity !== undefined) { sets.push('severity = ?'); params.push(b.severity); }
    if (b.priority !== undefined) { sets.push('priority = ?'); params.push(b.priority); }
    if (b.assignee_id !== undefined) { sets.push('assignee_id = ?'); params.push(b.assignee_id); }
    if (b.status !== undefined) {
      sets.push('status = ?'); params.push(b.status);
      sets.push('status_updated_at = CURRENT_TIMESTAMP');
    }
    if (b.iteration_id !== undefined) { sets.push('iteration_id = ?'); params.push(b.iteration_id); }
    if (b.attachments !== undefined) { sets.push('attachments = ?'); params.push(b.attachments); }
    if (b.estimated_hours !== undefined) { sets.push('estimated_hours = ?'); params.push(b.estimated_hours); }
    if (b.planned_completion_date !== undefined) { sets.push('planned_completion_date = ?'); params.push(b.planned_completion_date); }
    if (sets.length === 0) return
    params.push(id)
    return this.runQuery(`UPDATE bugs SET ${sets.join(', ')} WHERE id = ? `, params)
  }

  async deleteBug(id) {
    return this.runQuery('UPDATE bugs SET is_deleted = 1 WHERE id = ?', [id])
  }

  async syncRequirementStatus(reqId) {
    if (!reqId) return
    const all = promisify(this.db.all.bind(this.db))
    const get = promisify(this.db.get.bind(this.db))

    const tasks = await all('SELECT status FROM tasks WHERE requirement_id = ? AND is_deleted = 0', [reqId])
    if (tasks.length === 0) return

    const req = await get('SELECT status FROM requirements WHERE id = ?', [reqId])
    if (!req || req.status === '已上线') return

    const anyInProgress = tasks.some(t => t.status === '进行中')
    const allCompleted = tasks.every(t => t.status === '已完成')
    const anyCompleted = tasks.some(t => t.status === '已完成')

    let newStatus = null
    if (allCompleted) {
      newStatus = '测试中'
    } else if (anyInProgress || anyCompleted) {
      // If some are done but others pending, it's still 'Developing'
      newStatus = '开发中'
    }

    if (newStatus && req.status !== newStatus) {
      // Don't downgrade from Testing to Processing unless explicitly needed? 
      // Usually, if a task is reopened, it should go back to Developing.
      await this.runQuery('UPDATE requirements SET status = ? WHERE id = ?', [newStatus, reqId])
    }
  }

  async validatePassword(pw, hash) { return bcrypt.compare(pw, hash) }

  // --- 系统设置 ---
  async getSettings() {
    const all = promisify(this.db.all.bind(this.db))
    return all('SELECT * FROM system_settings')
  }

  async updateSettings(settings) {
    for (const [key, value] of Object.entries(settings)) {
      await this.runQuery('INSERT OR REPLACE INTO system_settings (key, value) VALUES (?, ?)', [key, JSON.stringify(value)])
    }
  }

  // --- 任务变更申请 ---
  async createTaskChangeRequest(req) {
    return this.runQuery('INSERT INTO task_change_requests (task_id, requester_id, field_name, old_value, new_value, reason) VALUES (?, ?, ?, ?, ?, ?)',
      [req.task_id, req.requester_id, req.field_name, req.old_value, req.new_value, req.reason])
  }

  async getAllChangeRequests(productId) {
    const all = promisify(this.db.all.bind(this.db))
    let sql = `
      SELECT cr.*, t.title as task_title, u.name as requester_name, r.name as reviewer_name 
      FROM task_change_requests cr
      JOIN tasks t ON cr.task_id = t.id
      JOIN users u ON cr.requester_id = u.id
      LEFT JOIN users r ON cr.reviewer_id = r.id
      LEFT JOIN iterations i ON t.iteration_id = i.id
      LEFT JOIN requirements req ON t.requirement_id = req.id
      WHERE 1=1
    `
    const params = []
    if (productId) {
      sql += ' AND (i.product_id = ? OR req.product_id = ?)'
      params.push(productId, productId)
    }
    return all(`${sql} ORDER BY cr.created_at DESC`, params)
  }

  async approveChangeRequest(id, reviewerId) {
    const get = promisify(this.db.get.bind(this.db))
    const cr = await get('SELECT * FROM task_change_requests WHERE id = ?', [id])
    if (!cr || cr.status !== '待审批') return

    // Apply change to task
    await this.runQuery(`UPDATE tasks SET ${cr.field_name} = ? WHERE id = ?`, [cr.new_value, cr.task_id])

    // Update request status
    return this.runQuery('UPDATE task_change_requests SET status = "已通过", reviewer_id = ?, reviewed_at = datetime("now") WHERE id = ?', [reviewerId, id])
  }

  async rejectChangeRequest(id, reviewerId) {
    return this.runQuery('UPDATE task_change_requests SET status = "已驳回", reviewer_id = ?, reviewed_at = datetime("now") WHERE id = ?', [reviewerId, id])
  }
}

const database = new Database()

// --- 中间件 ---
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]
  if (!token) return res.status(401).json({ success: false, message: '令牌缺失' })
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ success: false, message: '令牌失效' })
    req.user = user
    next()
  })
}

const authorize = (roles = []) => (req, res, next) => {
  if (roles.length > 0 && !roles.includes(req.user.role)) {
    return res.status(403).json({ success: false, message: `权限不足` })
  }
  next()
}

// --- 路由 ---
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body
  const user = await database.findUserByUsername(username)
  if (!user || !(await database.validatePassword(password, user.password))) {
    return res.status(401).json({ success: false, message: '账号或密码错误' })
  }
  await database.updateUserLastLogin(user.id)
  const token = jwt.sign({ id: user.id, username: user.username, name: user.name, role: user.role }, JWT_SECRET, { expiresIn: '24h' })
  res.json({ success: true, data: { user: { id: user.id, name: user.name, role: user.role }, token } })
})

app.get('/api/auth/verify', authenticateToken, (req, res) => {
  res.json({ success: true, data: { user: req.user } })
})

app.get('/api/users', authenticateToken, async (req, res) => {
  res.json({ success: true, data: await database.getAllUsers() })
})
app.post('/api/users', authenticateToken, authorize(['管理员']), async (req, res) => {
  try {
    await database.createUser(req.body)
    res.json({ success: true })
  } catch (e) {
    console.error("Create User Error:", e);
    res.status(500).json({ success: false, message: e.message })
  }
})
app.put('/api/users/:id', authenticateToken, authorize(['管理员']), async (req, res) => {
  try {
    await database.updateUser(req.params.id, req.body)
    res.json({ success: true })
  } catch (e) { res.status(500).json({ success: false, message: e.message }) }
})
app.put('/api/users/:id/reset-password', authenticateToken, authorize(['管理员']), async (req, res) => {
  try {
    const { password } = req.body
    if (!password) return res.status(400).json({ success: false, message: '密码不能为空' })
    await database.resetUserPassword(req.params.id, password)
    res.json({ success: true })
  } catch (e) { res.status(500).json({ success: false, message: e.message }) }
})
app.delete('/api/users/:id', authenticateToken, authorize(['管理员']), async (req, res) => {
  try {
    await database.deleteUser(req.params.id)
    res.json({ success: true })
  } catch (e) { res.status(500).json({ success: false, message: e.message }) }
})

// 产品
app.get('/api/products', authenticateToken, async (req, res) => {
  res.json({ success: true, data: await database.getAllProducts() })
})
app.post('/api/products', authenticateToken, authorize(['管理员', '产品经理']), async (req, res) => {
  const r = await database.createProduct({ ...req.body, owner_id: req.user.id })
  await database.logActivity(req.user.id, '产品', r.lastID, '创建', `创建产品: ${req.body.name} `)
  res.json({ success: true })
})
app.put('/api/products/:id', authenticateToken, authorize(['管理员', '产品经理']), async (req, res) => {
  await database.updateProduct(req.params.id, req.body)
  await database.logActivity(req.user.id, '产品', req.params.id, '更新', `更新产品: ${req.body.name} `)
  res.json({ success: true })
})
app.delete('/api/products/:id', authenticateToken, authorize(['管理员']), async (req, res) => {
  await database.deleteProduct(req.params.id)
  await database.logActivity(req.user.id, '产品', req.params.id, '删除', `标记产品删除`)
  res.json({ success: true })
})

// 需求
app.get('/api/requirements', authenticateToken, async (req, res) => {
  res.json({ success: true, data: await database.getAllRequirements(req.query.productId, req.query.iterationId, req.query.unassigned) })
})
app.post('/api/requirements', authenticateToken, authorize(['管理员', '产品经理']), async (req, res) => {
  const r = await database.createRequirement({ ...req.body, creator_id: req.user.id })
  await database.logActivity(req.user.id, '需求', r.lastID, '创建', `提交需求: ${req.body.title} `, req.body.product_id)
  res.json({ success: true })
})
app.put('/api/requirements/:id', authenticateToken, authorize(['管理员', '产品经理']), async (req, res) => {
  await database.updateRequirement(req.params.id, req.body)
  res.json({ success: true })
})
app.delete('/api/requirements/:id', authenticateToken, authorize(['管理员']), async (req, res) => {
  await database.deleteRequirement(req.params.id)
  res.json({ success: true })
})

app.get('/api/products/:id/member-stats', authenticateToken, async (req, res) => {
  try {
    const stats = await database.getProductMemberStats(req.params.id)
    res.json({ success: true, data: stats })
  } catch (e) {
    res.status(500).json({ success: false, message: e.message })
  }
})

// 迭代
app.get('/api/iterations', authenticateToken, async (req, res) => {
  res.json({ success: true, data: await database.getAllIterations(req.query.productId) })
})
app.post('/api/iterations', authenticateToken, authorize(['管理员', '产品经理']), async (req, res) => {
  try {
    const r = await database.createIteration(req.body)
    await database.logActivity(req.user.id, '迭代', r.lastID, '规划', `开启新迭代: ${req.body.name} `, req.body.product_id)
    res.json({ success: true })
  } catch (e) { res.status(500).json({ success: false, message: e.message }) }
})
app.put('/api/iterations/:id', authenticateToken, authorize(['管理员', '产品经理']), async (req, res) => {
  await database.updateIteration(req.params.id, req.body)
  res.json({ success: true })
})
app.delete('/api/iterations/:id', authenticateToken, authorize(['管理员']), async (req, res) => {
  await database.deleteIteration(req.params.id)
  res.json({ success: true })
})

// 任务
app.get('/api/tasks', authenticateToken, async (req, res) => {
  const assigneeId = req.query.assigneeId === 'me' ? req.user.id : req.query.assigneeId
  res.json({ success: true, data: await database.getAllTasks(req.query.iterationId, assigneeId, req.query.unassigned, req.query.productId) })
})
app.post('/api/tasks', authenticateToken, async (req, res) => {
  const r = await database.createTask(req.body)
  await database.logActivity(req.user.id, '任务', r.lastID, '创建', `分配任务: ${req.body.title} `, req.body.product_id)
  res.json({ success: true })
})
app.put('/api/tasks/:id', authenticateToken, async (req, res) => {
  await database.updateTask(req.params.id, req.body)
  res.json({ success: true })
})
app.delete('/api/tasks/:id', authenticateToken, async (req, res) => {
  await database.deleteTask(req.params.id)
  res.json({ success: true })
})

// 任务变更申请
app.get('/api/change-requests', authenticateToken, async (req, res) => {
  res.json({ success: true, data: await database.getAllChangeRequests(req.query.productId) })
})

app.post('/api/tasks/:id/change-requests', authenticateToken, async (req, res) => {
  try {
    await database.createTaskChangeRequest({
      ...req.body,
      task_id: req.params.id,
      requester_id: req.user.id
    })
    res.json({ success: true })
  } catch (e) { res.status(500).json({ success: false, message: e.message }) }
})

app.put('/api/change-requests/:id/approve', authenticateToken, authorize(['管理员', '产品经理']), async (req, res) => {
  await database.approveChangeRequest(req.params.id, req.user.id)
  res.json({ success: true })
})

app.put('/api/change-requests/:id/reject', authenticateToken, authorize(['管理员', '产品经理']), async (req, res) => {
  await database.rejectChangeRequest(req.params.id, req.user.id)
  res.json({ success: true })
})

// 缺陷
app.get('/api/bugs', authenticateToken, async (req, res) => {
  try {
    const assigneeId = req.query.assigneeId === 'me' ? req.user.id : req.query.assigneeId
    res.json({ success: true, data: await database.getAllBugs(req.query.productId, assigneeId, req.query.unassigned, req.query.iterationId) })
  } catch (e) { res.status(500).json({ success: false }) }
})
app.post('/api/bugs', authenticateToken, async (req, res) => {
  const r = await database.createBug({ ...req.body, creator_id: req.user.id })
  await database.logActivity(req.user.id, '缺陷', r.lastID, '报告', `提交缺陷: ${req.body.title} `, req.body.product_id)
  res.json({ success: true })
})
app.put('/api/bugs/:id', authenticateToken, async (req, res) => {
  await database.updateBug(req.params.id, req.body)
  res.json({ success: true })
})
app.delete('/api/bugs/:id', authenticateToken, authorize(['管理员', '测试工程师']), async (req, res) => {
  await database.deleteBug(req.params.id)
  res.json({ success: true })
})

// 文件上传 (OSS)
app.post('/api/upload', authenticateToken, upload.single('file'), async (req, res) => {
  try {
    const settingsData = await database.getSettings()
    const settings = {}
    settingsData.forEach(item => {
      try { settings[item.key] = JSON.parse(item.value) } catch (e) { settings[item.key] = item.value }
    })

    const ossConf = settings.oss
    if (!ossConf || !ossConf.accessKeyId || !ossConf.accessKeySecret || !ossConf.bucket) {
      return res.status(400).json({ success: false, message: '请先在系统设置中配置阿里云 OSS' })
    }

    const client = new OSS({
      region: ossConf.region || 'oss-cn-hangzhou',
      accessKeyId: ossConf.accessKeyId,
      accessKeySecret: ossConf.accessKeySecret,
      bucket: ossConf.bucket,
      endpoint: ossConf.endpoint || undefined
    })

    const filename = `attachments/${Date.now()}-${req.file.originalname}`
    const result = await client.put(filename, req.file.buffer)

    res.json({ success: true, url: result.url })
  } catch (e) {
    console.error("Upload error:", e)
    res.status(500).json({ success: false, message: e.message })
  }
})

// 系统设置
app.get('/api/settings', authenticateToken, authorize(['管理员']), async (req, res) => {
  try {
    const data = await database.getSettings()
    const settings = {}
    data.forEach(item => {
      try { settings[item.key] = JSON.parse(item.value) } catch (e) { settings[item.key] = item.value }
    })
    res.json({ success: true, data: settings })
  } catch (e) { res.status(500).json({ success: false, message: e.message }) }
})

app.put('/api/settings', authenticateToken, authorize(['管理员']), async (req, res) => {
  try {
    await database.updateSettings(req.body)
    res.json({ success: true })
  } catch (e) { res.status(500).json({ success: false, message: e.message }) }
})

// 统计
app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
  const { productId } = req.query
  const get = promisify(database.db.get.bind(database.db))

  let myTasksSql = 'SELECT COUNT(*) as count FROM tasks WHERE assignee_id = ? AND status != "已完成" AND is_deleted = 0'
  let myBugsSql = 'SELECT COUNT(*) as count FROM bugs WHERE assignee_id = ? AND status != "已关闭" AND is_deleted = 0'
  let systemSql = `SELECT
      (SELECT COUNT(*) FROM products WHERE is_deleted = 0) as products,
      (SELECT COUNT(*) FROM requirements WHERE is_deleted = 0 ${productId ? 'AND product_id = ?' : ''}) as requirements,
        (SELECT COUNT(*) FROM users) as users`

  const params = [req.user.id]
  const sysParams = productId ? [productId] : []

  if (productId) {
    myTasksSql += ' AND iteration_id IN (SELECT id FROM iterations WHERE product_id = ?)'
    myBugsSql += ' AND product_id = ?'
    params.push(productId)
  }

  const myTasks = await get(myTasksSql, params)
  const myBugs = await get(myBugsSql, params)
  const system = await get(systemSql, sysParams)

  // PM Cockpit Extras
  const backlogCount = productId ? await get('SELECT COUNT(*) as count FROM requirements WHERE product_id = ? AND iteration_id IS NULL AND is_deleted = 0', [productId]) : { count: 0 }
  const activeIteration = productId ? await get(`
    SELECT i.*,
      ((SELECT IFNULL(SUM(estimated_hours), 0) FROM tasks WHERE iteration_id = i.id AND is_deleted = 0) + 
       (SELECT IFNULL(SUM(estimated_hours), 0) FROM bugs WHERE iteration_id = i.id AND is_deleted = 0)) as total_hours,
      ((SELECT IFNULL(SUM(estimated_hours), 0) FROM tasks WHERE iteration_id = i.id AND status = '已完成' AND is_deleted = 0) +
       (SELECT IFNULL(SUM(estimated_hours), 0) FROM bugs WHERE iteration_id = i.id AND status = '已关闭' AND is_deleted = 0)) as completed_hours
    FROM iterations i 
    WHERE i.product_id = ? AND i.status = '进行中' AND i.is_deleted = 0 
    LIMIT 1
  `, [productId]) : null

  const all = promisify(database.db.all.bind(database.db))

  // Find overdue tasks for this product
  let overdueTasks = []
  if (productId) {
    overdueTasks = await all(`
      SELECT t.*, u.name as assignee_name, i.name as iteration_name
      FROM tasks t
      LEFT JOIN users u ON t.assignee_id = u.id
      LEFT JOIN iterations i ON t.iteration_id = i.id
      LEFT JOIN requirements r ON t.requirement_id = r.id
      WHERE (i.product_id = ? OR r.product_id = ?)
      AND t.planned_completion_date < date('now') 
      AND t.status != '已完成'
      AND t.is_deleted = 0
      ORDER BY t.planned_completion_date ASC
      LIMIT 10
    `, [productId, productId])

    // Find overdue bugs for this product
    const overdueBugs = await all(`
      SELECT b.*, u.name as assignee_name, i.name as iteration_name
      FROM bugs b
      LEFT JOIN users u ON b.assignee_id = u.id
      LEFT JOIN iterations i ON b.iteration_id = i.id
      WHERE b.product_id = ?
      AND b.planned_completion_date < date('now') 
      AND b.status NOT IN ('已解决', '已关闭', '已拒绝')
      AND b.is_deleted = 0
      ORDER BY b.planned_completion_date ASC
      LIMIT 10
    `, [productId])

    overdueTasks = [...overdueTasks, ...overdueBugs.map(b => ({ ...b, type: 'bug' }))]
  }

  res.json({
    success: true, data: {
      myTasks: myTasks.count,
      myBugs: myBugs.count,
      system,
      backlogCount: backlogCount.count,
      activeIteration,
      overdueTasks
    }
  })
})

app.get('/api/activities', authenticateToken, async (req, res) => {
  res.json({
    success: true, data: await database.getActivities({
      module: req.query.module,
      target_id: req.query.targetId,
      product_id: req.query.productId
    })
  })
})

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("GLOBAL ERROR:", err);
  res.status(500).json({ success: false, message: "Internal Server Error", error: err.message });
});

app.listen(PORT, () => console.log(`🚀 Server on ${PORT} `))
