"use client"

import React, { useEffect, useState } from "react"
import { Search, UserPlus, Mail, Shield, Activity, Calendar, MoreVertical, Edit2, Trash2, X, Check, Key } from "lucide-react"

type Member = {
  id: number
  name: string
  username: string
  email: string
  role: string
  join_date?: string
  last_login?: string
}

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [newMember, setNewMember] = useState({ name: "", username: "", password: "", role: "开发工程师" })
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editing, setEditing] = useState<Member | null>(null)
  const [showReset, setShowReset] = useState(false)
  const [resetData, setResetData] = useState<{ id: number; name: string } | null>(null)
  const [resetPasswordValue, setResetPasswordValue] = useState("")

  const fetchMembers = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const res = await fetch("http://localhost:3001/api/users", {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok && data?.data) {
        setMembers(data.data)
      }
    } catch (e) {
      console.error("Fetch members failed", e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMembers()
  }, [])

  const filteredMembers = members.filter(m =>
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.username.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Add member
  const addMember = async () => {
    if (!newMember.name || !newMember.username || !newMember.password) {
      alert("请填写必填项")
      return
    }
    try {
      const token = localStorage.getItem("token")
      const res = await fetch("http://localhost:3001/api/users", {
        method: "POST",
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newMember)
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setShowAdd(false)
        setNewMember({ name: "", username: "", password: "", role: "开发工程师" })
        fetchMembers()
      } else {
        alert(data.message || "创建成员失败")
      }
    } catch (e) {
      console.error("Add member failed", e)
      alert("服务器错误")
    }
  }

  // Edit helpers
  const startEdit = (m: Member) => {
    setEditingId(m.id)
    setEditing({ ...m })
  }
  const cancelEdit = () => { setEditingId(null); setEditing(null) }
  const onEditChange = (field: keyof Member, value: any) => {
    if (!editing) return
    setEditing({ ...editing, [field]: value })
  }
  const saveEdit = async () => {
    if (!editing?.id) return
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/users/${editing.id}`, {
        method: "PUT",
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(editing)
      })
      const data = await res.json()
      if (res.ok && data.success) {
        fetchMembers();
        setEditingId(null); setEditing(null)
      } else {
        alert(data.message || '更新失败')
      }
    } catch (e) {
      console.error("Update member failed", e)
    }
  }
  const deleteMember = async (id: number) => {
    if (!confirm("确定删除该成员吗？")) return
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/users/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok && data.success) {
        fetchMembers()
      } else {
        alert(data.message || '删除失败')
      }
    } catch (e) {
      console.error("Delete member failed", e)
    }
  }

  const resetPassword = async () => {
    if (!resetData || !resetPasswordValue) {
      alert("请输入新密码")
      return
    }
    try {
      const token = localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/users/${resetData.id}/reset-password`, {
        method: "PUT",
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ password: resetPasswordValue })
      })
      const data = await res.json()
      if (res.ok && data.success) {
        alert("密码重置成功")
        setShowReset(false)
        setResetData(null)
        setResetPasswordValue("")
      } else {
        alert(data.message || "重置失败")
      }
    } catch (e) {
      console.error("Reset password failed", e)
      alert("服务器错误")
    }
  }

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case '管理员': return 'bg-purple-100 text-purple-700'
      case '产品经理': return 'bg-orange-100 text-orange-700'
      case '测试工程师': return 'bg-cyan-100 text-cyan-700'
      default: return 'bg-blue-100 text-blue-700'
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">成员管理</h2>
          <p className="text-gray-500 mt-1">管理团队成员、角色分配及账号权限</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors shadow-sm"
        >
          <UserPlus size={18} />
          新增成员
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="搜索姓名、用户名..."
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">新增团队成员</h3>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">姓名 *</label>
                  <input className="w-full p-2 border border-gray-200 rounded-md" value={newMember.name} onChange={e => setNewMember({ ...newMember, name: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">用户名 *</label>
                  <input className="w-full p-2 border border-gray-200 rounded-md" value={newMember.username} onChange={e => setNewMember({ ...newMember, username: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">密码 *</label>
                <input type="password" placeholder="设置初始密码" className="w-full p-2 border border-gray-200 rounded-md" value={newMember.password} onChange={e => setNewMember({ ...newMember, password: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">角色</label>
                  <select className="w-full p-2 border border-gray-200 rounded-md" value={newMember.role} onChange={e => setNewMember({ ...newMember, role: e.target.value })}>
                    <option value="管理员">管理员</option>
                    <option value="产品经理">产品经理</option>
                    <option value="开发工程师">开发工程师</option>
                    <option value="测试工程师">测试工程师</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3">
              <button className="px-4 py-2 border border-gray-200 rounded-md hover:bg-white transition-colors" onClick={() => setShowAdd(false)}>取消</button>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors" onClick={addMember}>创建成员</button>
            </div>
          </div>
        </div>
      )}

      {showReset && resetData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">重置密码</h3>
              <button onClick={() => setShowReset(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-3 bg-blue-50 text-blue-700 rounded-lg text-sm">
                正在针对 <strong>{resetData.name}</strong> 的账号进行密码重置。
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">新密码 *</label>
                <input
                  type="password"
                  placeholder="请输入新密码"
                  className="w-full p-2 border border-gray-200 rounded-md focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  value={resetPasswordValue}
                  onChange={e => setResetPasswordValue(e.target.value)}
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3">
              <button className="px-4 py-2 border border-gray-200 rounded-md hover:bg-white transition-colors" onClick={() => setShowReset(false)}>取消</button>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors" onClick={resetPassword}>确认重置</button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm font-medium">
              <th className="px-6 py-4">成员信息</th>
              <th className="px-6 py-4">所属角色</th>
              <th className="px-6 py-4 hidden lg:table-cell">加入日期</th>
              <th className="px-6 py-4 hidden lg:table-cell">最后登录</th>
              <th className="px-6 py-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array(3).fill(0).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td colSpan={5} className="px-6 py-8"><div className="h-12 bg-gray-100 rounded"></div></td>
                </tr>
              ))
            ) : filteredMembers.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-500">暂无匹配的成员信息</td></tr>
            ) : filteredMembers.map(m => {
              const isEditing = editingId === m.id
              return (
                <tr key={m.id} className="hover:bg-gray-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                        {m.name[0]}
                      </div>
                      <div className="flex flex-col">
                        {isEditing && editing ? (
                          <input className="mb-1 p-1 text-sm border rounded" value={editing.name || ""} onChange={e => onEditChange('name', e.target.value)} />
                        ) : (
                          <span className="font-semibold text-gray-900">{m.name}</span>
                        )}
                        <span className="text-xs text-gray-500 flex items-center gap-1">@{m.username}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1.5">
                      {isEditing && editing ? (
                        <select className="text-xs p-1 border rounded" value={editing.role} onChange={e => onEditChange('role', e.target.value)}>
                          <option value="管理员">管理员</option>
                          <option value="产品经理">产品经理</option>
                          <option value="开发工程师">开发工程师</option>
                          <option value="测试工程师">测试工程师</option>
                        </select>
                      ) : (
                        <span className={`w-fit px-2 py-0.5 text-[11px] font-bold uppercase rounded ${getRoleBadgeColor(m.role)}`}>
                          {m.role}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 hidden lg:table-cell">
                    <div className="flex items-center gap-1.5"><Calendar size={14} /> {m.join_date || "-"}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 hidden lg:table-cell">
                    {m.last_login || "从未登录"}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      {isEditing ? (
                        <>
                          <button onClick={saveEdit} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors" title="保存"><Check size={18} /></button>
                          <button onClick={cancelEdit} className="p-2 text-gray-400 hover:bg-gray-100 rounded-lg transition-colors" title="取消"><X size={18} /></button>
                        </>
                      ) : (
                        <>
                          <button onClick={() => startEdit(m)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="编辑"><Edit2 size={18} /></button>
                          <button onClick={() => { setResetData({ id: m.id, name: m.name }); setShowReset(true) }} className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors" title="重置密码"><Key size={18} /></button>
                          <button onClick={() => deleteMember(m.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="删除"><Trash2 size={18} /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
