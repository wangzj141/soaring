import sqlite3 from 'sqlite3'
import { promisify } from 'util'
import bcrypt from 'bcryptjs'

interface User {
  id?: number
  name: string
  username: string
  password: string
  email: string
  role: string
  status: string
  join_date: string
  last_login?: string
}

class Database {
  private db: sqlite3.Database

  constructor() {
    this.db = new sqlite3.Database('project_admin.db')
    this.init()
  }

  private async init() {
    const run = promisify(this.db.run.bind(this.db))
    
    // 创建用户表
    await run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        email TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT '开发工程师',
        status TEXT NOT NULL DEFAULT '活跃',
        join_date TEXT NOT NULL,
        last_login TEXT
      )
    `)

    // 创建超级管理员账号
    const adminPassword = await bcrypt.hash('admin123', 10)
    await run(`
      INSERT OR IGNORE INTO users (name, username, password, email, role, status, join_date)
      VALUES ('超级管理员', 'admin', ?, 'admin@example.com', '管理员', '活跃', datetime('now'))
    `, [adminPassword])

    // 添加测试用户
    const testPassword = await bcrypt.hash('123456', 10)
    await run(`
      INSERT OR IGNORE INTO users (name, username, password, email, role, status, join_date)
      VALUES ('张三', 'zhangsan', ?, 'zhangsan@example.com', '开发工程师', '活跃', datetime('now'))
    `, [testPassword])
  }

  async findUserByUsername(username: string): Promise<User | null> {
    const get = promisify(this.db.get.bind(this.db))
    try {
      const user = await get('SELECT * FROM users WHERE username = ?', [username])
      return user as User || null
    } catch (error) {
      console.error('Error finding user:', error)
      return null
    }
  }

  async createUser(user: Omit<User, 'id'>): Promise<number> {
    const run = promisify(this.db.run.bind(this.db))
    const hashedPassword = await bcrypt.hash(user.password, 10)
    
    try {
      const result = await run(`
        INSERT INTO users (name, username, password, email, role, status, join_date)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [user.name, user.username, hashedPassword, user.email, user.role, user.status, user.join_date])
      
      return result.lastID || 0
    } catch (error) {
      console.error('Error creating user:', error)
      throw error
    }
  }

  async getAllUsers(): Promise<User[]> {
    const all = promisify(this.db.all.bind(this.db))
    try {
      const users = await all('SELECT id, name, username, email, role, status, join_date, last_login FROM users')
      return users as User[]
    } catch (error) {
      console.error('Error getting all users:', error)
      return []
    }
  }

  async updateUserLastLogin(userId: number): Promise<void> {
    const run = promisify(this.db.run.bind(this.db))
    try {
      await run('UPDATE users SET last_login = datetime("now") WHERE id = ?', [userId])
    } catch (error) {
      console.error('Error updating last login:', error)
    }
  }

  async updateUser(user: Partial<User> & { id: number }): Promise<void> {
    const { id, name, username, email, role, status } = user
    const run = promisify(this.db.run.bind(this.db))
    try {
      await run(
        `UPDATE users SET name = ?, username = ?, email = ?, role = ?, status = ? WHERE id = ?`,
        [name, username, email, role, status, id]
      )
    } catch (error) {
      console.error('Error updating user:', error)
      throw error
    }
  }

  async deleteUser(userId: number): Promise<void> {
    const run = promisify(this.db.run.bind(this.db))
    try {
      await run(`DELETE FROM users WHERE id = ?`, [userId])
    } catch (error) {
      console.error('Error deleting user:', error)
      throw error
    }
  }

  async validatePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword)
  }
}

export const database = new Database()
export type { User }

// New helper methods for CRUD from server side (optional convenience for in-memory usage)
export type { } 
