"use client"

import React, { useEffect, useState, Suspense } from "react"
import { Search, Plus, Lightbulb, Tag, Clock, ChevronRight, Filter, X, Trash2, Edit2, CheckCircle2 } from "lucide-react"
import { useSearchParams } from "next/navigation"
import { useAuth } from "../../../hooks/use-auth"

type Requirement = {
  id: number
  product_id: number
  title: string
  description: string
  status: string
  priority: string
  product_name: string
  created_at: string
  total_tasks: number
  completed_tasks: number
}

type Product = {
  id: number
  name: string
}

function RequirementsContent() {
  const searchParams = useSearchParams()
  const filterProductId = searchParams.get("productId")
  const { checkPermission } = useAuth()

  const [requirements, setRequirements] = useState<Requirement[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showAdd, setShowAdd] = useState(false)
  const [editingReq, setEditingReq] = useState<Requirement | null>(null)
  const [newReq, setNewReq] = useState({
    product_id: filterProductId || "",
    title: "",
    description: "",
    priority: "中"
  })

  const fetchRequirements = async () => {
    if (typeof window === 'undefined') return
    setLoading(true)
    try {
      const token = window.localStorage.getItem("token")
      const url = filterProductId
        ? `http://localhost:3001/api/requirements?productId=${filterProductId}`
        : "http://localhost:3001/api/requirements"

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok && data.data) {
        setRequirements(data.data)
      }
    } catch (e) {
      console.error("Fetch requirements failed", e)
    } finally {
      setLoading(false)
    }
  }

  const fetchProducts = async () => {
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch("http://localhost:3001/api/products", {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok) setProducts(data.data)
    } catch (e) { }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRequirements()
      fetchProducts()
    }, 150)
    return () => clearTimeout(timer)
  }, [filterProductId])

  const handleAddReq = async () => {
    if (!newReq.title || !newReq.product_id) return alert("请填写标题和选择所属产品")
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch("http://localhost:3001/api/requirements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(newReq)
      })
      if (res.ok) {
        setShowAdd(false)
        setNewReq({ product_id: filterProductId || "", title: "", description: "", priority: "中" })
        fetchRequirements()
      } else {
        const err = await res.json()
        alert(err.message || "创建失败")
      }
    } catch (e) {
      alert("服务器错误")
    }
  }

  const handleUpdateReq = async () => {
    if (!editingReq) return
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/requirements/${editingReq.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(editingReq)
      })
      if (res.ok) {
        setEditingReq(null)
        fetchRequirements()
      } else {
        const err = await res.json()
        alert(err.message || "更新失败")
      }
    } catch (e) {
      alert("更新失败")
    }
  }

  const handleDeleteReq = async (id: number) => {
    if (!confirm("确定要删除该需求吗？")) return
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/requirements/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        fetchRequirements()
      }
    } catch (e) {
      alert("删除失败")
    }
  }

  const filtered = requirements.filter(r =>
    r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.product_name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "进行中": return "text-blue-600 bg-blue-50"
      case "已评审": return "text-purple-600 bg-purple-50"
      case "规划中": return "text-amber-600 bg-amber-50"
      case "已上线": return "text-green-600 bg-green-50"
      default: return "text-gray-600 bg-gray-50"
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">
            {filterProductId ? "关联需求列表" : "需求池"}
          </h2>
          <p className="text-gray-500 mt-1">管理产品原型、用户故事及功能细节</p>
        </div>
        {checkPermission('create_requirement') && (
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95"
          >
            <Plus size={20} />
            提个需求
          </button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="搜索需求标题或产品名称..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          Array(3).fill(0).map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 animate-pulse rounded-xl"></div>
          ))
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
            <Lightbulb size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">还没有任何需求，快去开启你的奇思妙想吧！</p>
          </div>
        ) : filtered.map(req => (
          <div key={req.id} className="group flex items-center justify-between bg-white p-5 border border-gray-100 rounded-2xl hover:shadow-lg hover:border-indigo-100 transition-all cursor-pointer">
            <div className="flex items-center gap-5 flex-1">
              <div className="h-12 w-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <Lightbulb size={24} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-bold text-gray-900">{req.title}</h3>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase ${getStatusStyle(req.status)}`}>
                    {req.status}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1"><Tag size={12} /> {req.product_name}</span>
                  <span className="flex items-center gap-1"><Clock size={12} /> {req.created_at?.split(' ')[0]}</span>
                  {/* 自动化任务进度 */}
                  <span className="flex items-center gap-1 text-blue-600 font-bold">
                    <CheckCircle2 size={12} /> {req.completed_tasks}/{req.total_tasks} 任务
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-medium text-gray-900">优先级 {req.priority}</div>
                <div className="text-xs text-gray-400">来自产品经理</div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {checkPermission('edit_requirement') && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditingReq(req); }}
                    className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                  >
                    <Edit2 size={18} />
                  </button>
                )}
                {checkPermission('delete_requirement') && (
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteReq(req.id); }}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
              <ChevronRight size={20} className="text-gray-300 group-hover:text-indigo-600 transition-colors" />
            </div>
          </div>
        ))}
      </div>

      {/* 新增需求弹窗 */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b flex items-center justify-between bg-gray-50">
              <h3 className="text-xl font-bold text-gray-900">提交新需求</h3>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">所属产品 *</label>
                <select
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all bg-white"
                  value={newReq.product_id}
                  onChange={e => setNewReq({ ...newReq, product_id: e.target.value })}
                >
                  <option value="">请选择关联产品</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">需求标题 *</label>
                <input
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="简洁描述需求核心功能"
                  value={newReq.title}
                  onChange={e => setNewReq({ ...newReq, title: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">详细描述</label>
                <textarea
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-32 resize-none"
                  placeholder="用户场景、业务逻辑、验收标准..."
                  value={newReq.description}
                  onChange={e => setNewReq({ ...newReq, description: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">优先级</label>
                <select
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all bg-white"
                  value={newReq.priority}
                  onChange={e => setNewReq({ ...newReq, priority: e.target.value })}
                >
                  <option value="高">高 (P0)</option>
                  <option value="中">中 (P1)</option>
                  <option value="低">低 (P2)</option>
                </select>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t">
              <button className="px-5 py-2 text-gray-600 font-bold" onClick={() => setShowAdd(false)}>取消</button>
              <button className="px-5 py-2 bg-indigo-600 text-white font-bold rounded-xl shadow-md active:scale-95 transition-all" onClick={handleAddReq}>立即提交</button>
            </div>
          </div>
        </div>
      )}

      {/* 编辑需求弹窗 */}
      {editingReq && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b flex items-center justify-between bg-indigo-50 text-indigo-700">
              <h3 className="text-xl font-bold">编辑需求</h3>
              <button onClick={() => setEditingReq(null)}><X size={24} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">需求标题 *</label>
                <input
                  className="w-full p-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={editingReq.title}
                  onChange={e => setEditingReq({ ...editingReq, title: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">状态</label>
                  <select
                    className="w-full p-2.5 border border-gray-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-indigo-500"
                    value={editingReq.status}
                    onChange={e => setEditingReq({ ...editingReq, status: e.target.value })}
                  >
                    <option value="规划中">规划中</option>
                    <option value="进行中">进行中</option>
                    <option value="已评审">已评审</option>
                    <option value="已上线">已上线</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">优先级</label>
                  <select
                    className="w-full p-2.5 border border-gray-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-indigo-500"
                    value={editingReq.priority}
                    onChange={e => setEditingReq({ ...editingReq, priority: e.target.value })}
                  >
                    <option value="高">高 (P0)</option>
                    <option value="中">中 (P1)</option>
                    <option value="低">低 (P2)</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">详细描述</label>
                <textarea
                  className="w-full p-2.5 border border-gray-200 rounded-lg h-32 resize-none outline-none focus:ring-2 focus:ring-indigo-500"
                  value={editingReq.description}
                  onChange={e => setEditingReq({ ...editingReq, description: e.target.value })}
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t">
              <button className="px-5 py-2 text-gray-600 font-bold" onClick={() => setEditingReq(null)}>取消</button>
              <button className="px-5 py-2 bg-indigo-600 text-white font-bold rounded-lg shadow-sm" onClick={handleUpdateReq}>保存修改</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function RequirementsPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading...</div>}>
      <RequirementsContent />
    </Suspense>
  )
}
