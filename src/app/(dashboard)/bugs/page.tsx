"use client"

import React, { useEffect, useState } from "react"
import { Search, Plus, Bug, User, Clock, AlertTriangle, CheckCircle2, XCircle, X, Trash2, Edit2, GitBranch, Tag, Shield, Paperclip, Upload, Play, ChevronLeft, ChevronRight, Target } from "lucide-react"
import { useAuth } from "../../../hooks/use-auth"

type BugItem = {
  id: number
  title: string
  description: string
  steps: string
  severity: string
  priority: string
  status: string
  assignee_id: number
  assignee_name: string
  product_id: number
  product_name: string
  iteration_id: number
  iteration_name: string
  created_at: string
  attachments?: string
  estimated_hours?: number
  planned_completion_date?: string
  is_delayed?: number
}

type Product = { id: number; name: string }
type Iteration = { id: number; name: string; product_id: number }
type Member = { id: number; name: string }

export default function BugsPage() {
  const { checkPermission } = useAuth()
  const [bugs, setBugs] = useState<BugItem[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [iterations, setIterations] = useState<Iteration[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showAdd, setShowAdd] = useState(false)
  const [editingBug, setEditingBug] = useState<BugItem | null>(null)
  const [newBug, setNewBug] = useState({
    title: "",
    steps: "",
    severity: "一般",
    priority: "中",
    product_id: "",
    iteration_id: "",
    assignee_id: "",
    attachments: "",
    estimated_hours: "",
    planned_completion_date: ""
  })
  const [previewMedia, setPreviewMedia] = useState<{ urls: string[], index: number } | null>(null)

  // Attachment Handling logic
  const [uploading, setUploading] = useState(false)
  const [newAttachments, setNewAttachments] = useState<string[]>([])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: 'new' | 'edit') => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)

    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch("http://localhost:3001/api/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      })
      const data = await res.json()
      if (data.success) {
        if (target === 'new') {
          setNewAttachments(prev => [...prev, data.url])
        } else if (editingBug) {
          const current = editingBug.attachments ? JSON.parse(editingBug.attachments) : []
          setEditingBug({ ...editingBug, attachments: JSON.stringify([...current, data.url]) })
        }
      } else {
        alert(data.message || "上传失败")
      }
    } catch (e) {
      alert("上传出错")
    } finally {
      setUploading(false)
    }
  }

  const removeAttachment = (url: string, target: 'new' | 'edit') => {
    if (target === 'new') {
      setNewAttachments(prev => prev.filter(u => u !== url))
    } else if (editingBug) {
      const current = editingBug.attachments ? JSON.parse(editingBug.attachments) : []
      setEditingBug({ ...editingBug, attachments: JSON.stringify(current.filter((u: string) => u !== url)) })
    }
  }

  const fetchData = async () => {
    if (typeof window === 'undefined') return
    setLoading(true)
    try {
      const token = window.localStorage.getItem("token")
      const headers = { Authorization: `Bearer ${token}` }

      const [resBugs, resProds, resIters, resMems] = await Promise.all([
        fetch("http://localhost:3001/api/bugs", { headers }),
        fetch("http://localhost:3001/api/products", { headers }),
        fetch("http://localhost:3001/api/iterations", { headers }),
        fetch("http://localhost:3001/api/users", { headers })
      ])

      const [bugsData, prodsData, itersData, memsData] = await Promise.all([
        resBugs.json(), resProds.json(), resIters.json(), resMems.json()
      ])

      if (bugsData.success) setBugs(bugsData.data)
      if (prodsData.success) setProducts(prodsData.data)
      if (itersData.success) setIterations(itersData.data)
      if (memsData.success) setMembers(memsData.data)
    } catch (e) {
      console.error("Fetch data failed", e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(fetchData, 150)
    return () => clearTimeout(timer)
  }, [])

  const handleAddBug = async () => {
    if (!newBug.title || !newBug.product_id) return alert("请填写标题和所属产品")
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch("http://localhost:3001/api/bugs", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...newBug,
          attachments: JSON.stringify(newAttachments)
        })
      })
      if (res.ok) {
        setShowAdd(false)
        setNewBug({ title: "", steps: "", severity: "一般", priority: "中", product_id: "", iteration_id: "", assignee_id: "", attachments: "", estimated_hours: "", planned_completion_date: "" })
        setNewAttachments([])
        fetchData()
      }
    } catch (e) {
      alert("创建失败")
    }
  }

  const handleUpdateBug = async () => {
    if (!editingBug) return
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/bugs/${editingBug.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(editingBug)
      })
      if (res.ok) {
        setEditingBug(null)
        fetchData()
      }
    } catch (e) {
      alert("更新失败")
    }
  }

  const handleQuickStatusUpdate = async (id: number, status: string) => {
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/bugs/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status })
      })
      if (res.ok) {
        fetchData()
      }
    } catch (e) { }
  }

  const handleDeleteBug = async (id: number) => {
    if (!confirm("确定要删除该缺陷记录吗？")) return
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/bugs/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        fetchData()
      } else {
        const data = await res.json()
        alert(data.message || "删除失败")
      }
    } catch (e) {
      alert("删除失败")
    }
  }

  const filteredBugs = bugs.filter(b =>
    b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    b.product_name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getSeverityStyle = (sev: string) => {
    switch (sev) {
      case "致命": return "text-red-700 bg-red-50 border-red-100"
      case "严重": return "text-orange-700 bg-orange-50 border-orange-100"
      case "一般": return "text-blue-700 bg-blue-50 border-blue-100"
      case "提示": return "text-emerald-700 bg-emerald-50 border-emerald-100"
      default: return "text-gray-600 bg-gray-50 border-gray-100"
    }
  }

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "待处理": return "text-amber-700 bg-amber-50 border-amber-100"
      case "修复中": return "text-blue-700 bg-blue-50 border-blue-100"
      case "待测试": return "text-indigo-700 bg-indigo-50 border-indigo-100"
      case "测试中": return "text-purple-700 bg-purple-50 border-purple-100"
      case "已解决": return "text-green-700 bg-green-50 border-green-100"
      case "已关闭": return "text-gray-700 bg-gray-50 border-gray-100"
      case "重新打开": return "text-rose-700 bg-rose-50 border-rose-100"
      case "已拒绝": return "text-gray-400 bg-gray-50 border-gray-100 line-through"
      default: return "text-gray-600 bg-gray-50 border-gray-100"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "待处理": return <Clock size={14} className="text-amber-500" />
      case "修复中": return <Play size={14} className="text-blue-500" />
      case "待测试": return <Shield size={14} className="text-indigo-500" />
      case "测试中": return <Target size={14} className="text-purple-500" />
      case "已解决": return <CheckCircle2 size={14} className="text-green-500" />
      case "已关闭": return <XCircle size={14} className="text-gray-400" />
      case "重新打开": return <AlertTriangle size={14} className="text-rose-500" />
      case "已拒绝": return <X size={14} className="text-gray-300" />
      default: return <Clock size={14} />
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">缺陷跟踪</h2>
          <p className="text-gray-500 mt-1">关联产品与迭代，系统化管理研发质量</p>
        </div>
        {checkPermission('create_bug') && (
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold transition-all shadow-md active:scale-95"
          >
            <Bug size={18} />
            报告缺陷
          </button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="搜索缺陷标题、产品名称..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-sm font-medium">
              <th className="px-6 py-4">缺陷标题</th>
              <th className="px-6 py-4">关联信息</th>
              <th className="px-6 py-4">严重程度</th>
              <th className="px-6 py-4">计划完成</th>
              <th className="px-6 py-4">预估工时</th>
              <th className="px-6 py-4 text-center">证明/附件</th>
              <th className="px-6 py-4">处理人</th>
              <th className="px-6 py-4">状态</th>
              <th className="px-6 py-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array(3).fill(0).map((_, i) => (
                <tr key={i} className="animate-pulse"><td colSpan={7} className="px-6 py-8"><div className="h-8 bg-gray-100 rounded w-full"></div></td></tr>
              ))
            ) : filteredBugs.length === 0 ? (
              <tr><td colSpan={7} className="px-6 py-12 text-center text-gray-500">暂无匹配的缺陷信息</td></tr>
            ) : filteredBugs.map(bug => (
              <tr key={bug.id} className="hover:bg-gray-50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className="font-semibold text-gray-900 mb-1 line-clamp-1">{bug.title}</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-1.5 text-xs text-gray-600 font-medium">
                      <Tag size={12} className="text-gray-400" /> {bug.product_name}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-blue-600 font-medium">
                      <GitBranch size={12} className="text-blue-400" /> {bug.iteration_name || "未排期"}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-0.5 text-[11px] font-bold rounded border ${getSeverityStyle(bug.severity)}`}>
                    {bug.severity}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className={`text-[11px] font-bold ${bug.is_delayed ? 'text-rose-600' : 'text-gray-600'}`}>
                      {bug.planned_completion_date || "--"}
                    </span>
                    {bug.is_delayed === 1 && <span className="text-[9px] font-black text-rose-500 animate-pulse">OVERDUE</span>}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="text-sm font-bold text-gray-700">{bug.estimated_hours || 0}h</span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex justify-center">
                    {bug.attachments && JSON.parse(bug.attachments).length > 0 ? (
                      <div className="flex -space-x-2 overflow-hidden">
                        {JSON.parse(bug.attachments || "[]").slice(0, 3).map((url: string, idx: number) => (
                          <div key={idx} className="inline-block h-6 w-6 rounded-md ring-2 ring-white overflow-hidden bg-gray-100 cursor-pointer" onClick={() => setPreviewMedia({ urls: JSON.parse(bug.attachments!), index: idx })}>
                            {url.match(/\.(mp4|webm|ogg|mov)$|video/i) ? (
                              <div className="w-full h-full flex items-center justify-center bg-blue-50 text-blue-500"><Play size={10} /></div>
                            ) : (
                              <img src={url} className="w-full h-full object-cover" />
                            )}
                          </div>
                        ))}
                        {JSON.parse(bug.attachments).length > 3 && (
                          <div className="flex items-center justify-center h-6 w-6 rounded-md ring-2 ring-white bg-gray-50 text-[10px] font-black text-gray-400">+{JSON.parse(bug.attachments).length - 3}</div>
                        )}
                      </div>
                    ) : (
                      <button onClick={() => setEditingBug(bug)} className="text-[10px] font-black text-gray-400 hover:text-red-500 transition-colors uppercase flex items-center gap-1">
                        <Paperclip size={10} /> 待补充
                      </button>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <div className="h-6 w-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold">
                      {bug.assignee_name?.[0] || "?"}
                    </div>
                    {bug.assignee_name || "未指派"}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-xs font-bold ${getStatusStyle(bug.status)}`}>
                    {getStatusIcon(bug.status)}
                    {bug.status}
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {/* Workflow Buttons */}
                    <div className="flex items-center gap-1 mr-2 bg-gray-50 p-1 rounded-lg">
                      {bug.status === '待处理' && (
                        <button onClick={() => handleQuickStatusUpdate(bug.id, '修复中')} title="开始修复" className="p-1 px-2 text-blue-600 hover:bg-white rounded transition-all text-[10px] font-bold">开始</button>
                      )}
                      {bug.status === '修复中' && (
                        <button onClick={() => handleQuickStatusUpdate(bug.id, '待测试')} title="提交测试" className="p-1 px-2 text-indigo-600 hover:bg-white rounded transition-all text-[10px] font-bold">提测</button>
                      )}
                      {bug.status === '待测试' && (
                        <button onClick={() => handleQuickStatusUpdate(bug.id, '测试中')} title="开始测试" className="p-1 px-2 text-purple-600 hover:bg-white rounded transition-all text-[10px] font-bold">测试</button>
                      )}
                      {(bug.status === '测试中' || bug.status === '待测试' || bug.status === '已解决') && (
                        <button onClick={() => handleQuickStatusUpdate(bug.id, '已关闭')} title="确认修复" className="p-1 px-2 text-green-600 hover:bg-white rounded transition-all text-[10px] font-bold">关闭</button>
                      )}
                      {(bug.status === '测试中' || bug.status === '待测试') && (
                        <button onClick={() => handleQuickStatusUpdate(bug.id, '重新打开')} title="仍有缺陷" className="p-1 px-2 text-red-600 hover:bg-white rounded transition-all text-[10px] font-bold">打回</button>
                      )}
                      {bug.status === '已关闭' && (
                        <button onClick={() => handleQuickStatusUpdate(bug.id, '重新打开')} title="重新激活" className="p-1 px-2 text-rose-600 hover:bg-white rounded transition-all text-[10px] font-bold">激活</button>
                      )}
                    </div>

                    <button onClick={() => setEditingBug(bug)} title="上传附件/证据" className="flex items-center gap-1 px-3 py-1.5 text-gray-500 hover:text-red-600 bg-white hover:bg-gray-50 rounded-lg transition-all text-[11px] font-black uppercase border border-gray-100 shadow-sm">
                      <Paperclip size={14} />
                    </button>
                    {checkPermission('edit_bug') && (
                      <button onClick={() => setEditingBug(bug)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Edit2 size={16} /></button>
                    )}
                    {checkPermission('delete_bug') && (
                      <button onClick={() => handleDeleteBug(bug.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={16} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 新增缺陷弹窗 */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b flex items-center justify-between bg-red-50 text-red-700">
              <h3 className="text-xl font-bold">报告新缺陷</h3>
              <button onClick={() => setShowAdd(false)}><X size={24} /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">所属产品 *</label>
                  <select
                    className="w-full p-2.5 border border-gray-200 rounded-lg bg-white"
                    value={newBug.product_id}
                    onChange={e => setNewBug({ ...newBug, product_id: e.target.value })}
                  >
                    <option value="">请选择产品</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">计划修复迭代</label>
                  <select
                    className="w-full p-2.5 border border-gray-200 rounded-lg bg-white"
                    value={newBug.iteration_id}
                    onChange={e => setNewBug({ ...newBug, iteration_id: e.target.value })}
                  >
                    <option value="">待排期</option>
                    {iterations.filter(i => !newBug.product_id || i.product_id === parseInt(newBug.product_id)).map(i => (
                      <option key={i.id} value={i.id}>{i.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">缺陷标题 *</label>
                <input
                  className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="Bug 的简要描述"
                  value={newBug.title}
                  onChange={e => setNewBug({ ...newBug, title: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">严重程度</label>
                  <select className="w-full p-2.5 border border-gray-200 rounded-lg bg-white" value={newBug.severity} onChange={e => setNewBug({ ...newBug, severity: e.target.value })}>
                    <option value="致命">致命</option><option value="严重">严重</option><option value="一般">一般</option><option value="提示">提示</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">指派给</label>
                  <select className="w-full p-2.5 border border-gray-200 rounded-lg bg-white" value={newBug.assignee_id} onChange={e => setNewBug({ ...newBug, assignee_id: e.target.value })}>
                    <option value="">未指派</option>
                    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">预估工时</label>
                  <input
                    type="number"
                    step="0.5"
                    className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-red-500"
                    placeholder="小时"
                    value={newBug.estimated_hours}
                    onChange={e => setNewBug({ ...newBug, estimated_hours: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">计划修复日期</label>
                  <input
                    type="date"
                    className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-red-500"
                    value={newBug.planned_completion_date}
                    onChange={e => setNewBug({ ...newBug, planned_completion_date: e.target.value })}
                  />
                </div>
              </div>
              {/* Attachment Section - Moved to top for visibility */}
              <div className="p-5 bg-red-50/50 rounded-2xl border border-red-100/50 space-y-4 shadow-inner">
                <label className="text-sm font-black text-red-800 flex items-center justify-between">
                  <span className="flex items-center gap-2"><Upload size={18} /> 证据上传 (截图/视频)</span>
                  <span className="text-[10px] text-gray-400 font-medium">支持拖拽或选择文件</span>
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {newAttachments.map((url, idx) => (
                    <div key={url} className="relative aspect-square rounded-lg border border-gray-100 overflow-hidden group bg-gray-50 shadow-sm cursor-pointer" onClick={() => setPreviewMedia({ urls: newAttachments, index: idx })}>
                      {url.match(/\.(mp4|webm|ogg|mov)$|video/i) ? (
                        <div className="w-full h-full flex items-center justify-center text-blue-500 bg-blue-50">
                          <Play size={20} />
                        </div>
                      ) : (
                        <img src={url} className="w-full h-full object-cover" />
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); removeAttachment(url, 'new'); }}
                        className="absolute top-1 right-1 h-5 w-5 bg-black/50 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={10} />
                      </button>
                    </div>
                  ))}
                  <label className="aspect-square rounded-lg border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 hover:border-red-400 hover:text-red-500 hover:bg-white transition-all cursor-pointer shadow-sm">
                    {uploading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div> : <Upload size={20} />}
                    <span className="text-[10px] mt-1 font-bold">{uploading ? '上传中' : '点击上传'}</span>
                    <input type="file" className="hidden" onChange={e => handleFileUpload(e, 'new')} accept="image/*,video/*" />
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">重现步骤</label>
                <textarea className="w-full p-2.5 border border-gray-200 rounded-lg h-24 resize-none text-sm" placeholder="1. 打开页面... 2. 点击按钮..." value={newBug.steps} onChange={e => setNewBug({ ...newBug, steps: e.target.value })} />
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t">
              <button className="px-5 py-2 text-gray-600 font-bold" onClick={() => setShowAdd(false)}>取消</button>
              <button className="px-5 py-2 bg-red-600 text-white font-bold rounded-lg shadow-sm" onClick={handleAddBug}>提交 Bug</button>
            </div>
          </div>
        </div>
      )}

      {/* 编辑缺陷弹窗 */}
      {editingBug && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b flex items-center justify-between bg-blue-50 text-blue-700">
              <h3 className="text-xl font-bold">处理缺陷</h3>
              <button onClick={() => setEditingBug(null)}><X size={24} /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">状态</label>
                  <select
                    className="w-full p-2.5 border border-gray-200 rounded-lg bg-white"
                    value={editingBug.status}
                    onChange={e => setEditingBug({ ...editingBug, status: e.target.value })}
                  >
                    <option value="待处理">待处理</option>
                    <option value="修复中">修复中</option>
                    <option value="待测试">待测试</option>
                    <option value="测试中">测试中</option>
                    <option value="已解决">已解决</option>
                    <option value="重新打开">重新打开</option>
                    <option value="已关闭">已关闭</option>
                    <option value="已拒绝">已拒绝</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">指派给</label>
                  <select className="w-full p-2.5 border border-gray-200 rounded-lg bg-white" value={editingBug.assignee_id || ""} onChange={e => setEditingBug({ ...editingBug, assignee_id: parseInt(e.target.value) })}>
                    <option value="">未指派</option>
                    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">计划修复迭代</label>
                <select
                  className="w-full p-2.5 border border-gray-200 rounded-lg bg-white"
                  value={editingBug.iteration_id || ""}
                  onChange={e => setEditingBug({ ...editingBug, iteration_id: parseInt(e.target.value) })}
                >
                  <option value="">待排期</option>
                  {iterations.filter(i => i.product_id === editingBug.product_id).map(i => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">预估工时</label>
                  <input
                    type="number"
                    step="0.5"
                    className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="小时"
                    value={editingBug.estimated_hours || ""}
                    onChange={e => setEditingBug({ ...editingBug, estimated_hours: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">计划修复日期</label>
                  <input
                    type="date"
                    className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={editingBug.planned_completion_date || ""}
                    onChange={e => setEditingBug({ ...editingBug, planned_completion_date: e.target.value })}
                  />
                </div>
              </div>
              {/* Attachment Section - Moved to top for visibility */}
              <div className="space-y-1.5 bg-blue-50/50 p-4 rounded-xl border border-blue-100/50">
                <label className="text-sm font-bold text-gray-700 flex items-center gap-2 mb-3">
                  <Paperclip size={16} className="text-blue-500" /> 附件证据管理
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(editingBug.attachments ? JSON.parse(editingBug.attachments) : []).map((url: string, idx: number) => (
                    <div key={url} className="relative aspect-square rounded-lg border border-gray-100 overflow-hidden group bg-white shadow-sm cursor-pointer" onClick={() => setPreviewMedia({ urls: JSON.parse(editingBug.attachments!), index: idx })}>
                      {url.match(/\.(mp4|webm|ogg|mov)$|video/i) ? (
                        <div className="w-full h-full flex items-center justify-center text-blue-500 bg-blue-50">
                          <Play size={20} />
                        </div>
                      ) : (
                        <img src={url} className="w-full h-full object-cover" />
                      )}
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity gap-2">
                        <Search size={14} className="text-white" />
                        <button onClick={(e) => { e.stopPropagation(); removeAttachment(url, 'edit'); }} className="p-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700"><Trash2 size={14} /></button>
                      </div>
                    </div>
                  ))}
                  <label className="aspect-square rounded-lg border-2 border-dashed border-gray-200 bg-white flex flex-col items-center justify-center text-gray-400 hover:border-blue-400 hover:text-blue-500 transition-all cursor-pointer shadow-sm">
                    {uploading ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div> : <Upload size={20} />}
                    <span className="text-[10px] mt-1 font-bold">追加文件</span>
                    <input type="file" className="hidden" onChange={e => handleFileUpload(e, 'edit')} accept="image/*,video/*" />
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">重现步骤</label>
                <textarea className="w-full p-2.5 border border-gray-200 rounded-lg h-32 resize-none text-sm" placeholder="1. 打开页面... 2. 点击按钮..." value={editingBug.steps || ""} onChange={e => setEditingBug({ ...editingBug, steps: e.target.value })} />
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t">
              <button className="px-5 py-2 text-gray-600 font-bold" onClick={() => setEditingBug(null)}>取消</button>
              <button className="px-5 py-2 bg-blue-600 text-white font-bold rounded-lg shadow-sm" onClick={handleUpdateBug}>保存修改</button>
            </div>
          </div>
        </div>
      )}
      {previewMedia && <MediaPreview urls={previewMedia.urls} initialIndex={previewMedia.index} onClose={() => setPreviewMedia(null)} />}
    </div>
  )
}

{/* 全局预览组件 */ }
function MediaPreview({ urls, initialIndex, onClose }: { urls: string[]; initialIndex: number; onClose: () => void }) {
  const [index, setIndex] = useState(initialIndex);
  const url = urls[index];
  const isVideo = url?.match(/\.(mp4|webm|ogg|mov)$|video/i);

  return (
    <div className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={onClose}>
      <button className="absolute top-6 right-6 text-white/50 hover:text-white transition-colors z-[110]" onClick={onClose}>
        <X size={40} />
      </button>

      {urls.length > 1 && (
        <>
          <button
            className="absolute left-6 top-1/2 -translate-y-1/2 p-4 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-all z-[110]"
            onClick={(e) => { e.stopPropagation(); setIndex((index - 1 + urls.length) % urls.length); }}
          >
            <ChevronLeft size={48} />
          </button>
          <button
            className="absolute right-6 top-1/2 -translate-y-1/2 p-4 text-white/50 hover:text-white hover:bg-white/10 rounded-full transition-all z-[110]"
            onClick={(e) => { e.stopPropagation(); setIndex((index + 1) % urls.length); }}
          >
            <ChevronRight size={48} />
          </button>
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 text-white/50 font-bold text-sm bg-black/40 px-4 py-2 rounded-full backdrop-blur-md">
            {index + 1} / {urls.length}
          </div>
        </>
      )}

      <div className="max-w-5xl max-h-[90vh] flex items-center justify-center" onClick={e => e.stopPropagation()}>
        {isVideo ? (
          <video key={url} src={url} controls autoPlay className="max-w-full max-h-[90vh] rounded-lg shadow-2xl" />
        ) : (
          <img key={url} src={url} className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl animate-in zoom-in-95 duration-300" />
        )}
      </div>
    </div>
  );
}
