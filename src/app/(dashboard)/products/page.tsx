"use client"

import React, { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { Search, Plus, Package, User, Clock, MoreVertical, ExternalLink, Trash2, Edit2, ArrowRight, GitBranch } from "lucide-react"
import Link from "next/link"

type Product = {
  id: number
  name: string
  description: string
  status: string
  owner_id: number
  owner_name: string
  created_at: string
  total_reqs: number
  completed_reqs: number
  formal_members: number
  active_iteration_name: string | null
  member_ids: string | null // Comma-separated from backend
}

type UserType = {
  id: number
  name: string
  role: string
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [users, setUsers] = useState<UserType[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showAdd, setShowAdd] = useState(false)
  const [editingProduct, setEditingProduct] = useState<any>(null)
  const [newProduct, setNewProduct] = useState<any>({ name: "", description: "", owner_id: 0, member_ids: [] })
  const router = useRouter()

  const fetchProducts = async () => {
    if (typeof window === 'undefined') return
    setLoading(true)
    try {
      const token = window.localStorage.getItem("token")
      if (!token) return

      const [pRes, uRes] = await Promise.all([
        fetch("http://localhost:3001/api/products", { headers: { Authorization: `Bearer ${token}` } }),
        fetch("http://localhost:3001/api/users", { headers: { Authorization: `Bearer ${token}` } })
      ])

      const pData = await pRes.json()
      const uData = await uRes.json()

      if (pData.success) setProducts(pData.data || [])
      if (uData.success) setUsers(uData.data || [])
    } catch (e) {
      console.error("Fetch failed", e)
    } finally {
      setLoading(false)
    }
  }

  const handleAddProduct = async () => {
    if (!newProduct.name) return alert("请输入产品名称")
    if (!newProduct.owner_id) return alert("请选择负责人")
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch("http://localhost:3001/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(newProduct)
      })
      if (res.ok) {
        setShowAdd(false)
        setNewProduct({ name: "", description: "", owner_id: 0, member_ids: [] })
        fetchProducts()
      } else {
        const err = await res.json()
        alert(err.message || "创建失败")
      }
    } catch (e) {
      alert("服务器错误")
    }
  }

  const handleUpdateProduct = async () => {
    if (!editingProduct) return
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/products/${editingProduct.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(editingProduct)
      })
      if (res.ok) {
        setEditingProduct(null)
        fetchProducts()
      }
    } catch (e) {
      alert("更新失败")
    }
  }

  const handleDeleteProduct = async (id: number) => {
    if (!confirm("确定要彻底删除该产品及其所有关联数据吗？")) return
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/products/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        fetchProducts()
      } else {
        const err = await res.json()
        alert(err.message || "删除失败")
      }
    } catch (e) {
      alert("删除失败")
    }
  }

  useEffect(() => {
    const timer = setTimeout(fetchProducts, 150)
    return () => clearTimeout(timer)
  }, [])

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  const getStatusColor = (status: string) => {
    switch (status) {
      case "进行中": return "bg-blue-100 text-blue-700 border-blue-200"
      case "规划中": return "bg-amber-100 text-amber-700 border-amber-200"
      case "已完成": return "bg-green-100 text-green-700 border-green-200"
      default: return "bg-gray-100 text-gray-700 border-gray-200"
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">产品矩阵</h2>
          <p className="text-gray-500 mt-1 text-lg">规划核心资产，驱动业务增长</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-200 active:scale-95"
        >
          <Plus size={20} />
          定义新产品
        </button>
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b flex items-center justify-between bg-gray-50">
              <h3 className="text-xl font-bold text-gray-900">定义新产品</h3>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <Plus size={24} className="rotate-45" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">产品名称 *</label>
                <input
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="例如：电商平台 2.0"
                  value={newProduct.name}
                  onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">负责人 *</label>
                  <select
                    className="w-full p-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newProduct.owner_id}
                    onChange={e => setNewProduct({ ...newProduct, owner_id: parseInt(e.target.value) })}
                  >
                    <option value={0}>请选择...</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">产品状态</label>
                  <select
                    className="w-full p-3 border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newProduct.status}
                    onChange={e => setNewProduct({ ...newProduct, status: e.target.value })}
                  >
                    <option value="进行中">进行中</option>
                    <option value="规划中">规划中</option>
                    <option value="已完成">已完成</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">团队成员</label>
                <div className="grid grid-cols-2 gap-2 p-3 border border-gray-200 rounded-xl max-h-40 overflow-y-auto">
                  {users.map(u => (
                    <label key={u.id} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded transition-colors text-sm">
                      <input
                        type="checkbox"
                        className="rounded text-blue-600 focus:ring-blue-500"
                        checked={newProduct.member_ids?.includes(u.id)}
                        onChange={e => {
                          const ids = newProduct.member_ids || []
                          if (e.target.checked) setNewProduct({ ...newProduct, member_ids: [...ids, u.id] })
                          else setNewProduct({ ...newProduct, member_ids: ids.filter((id: number) => id !== u.id) })
                        }}
                      />
                      <span>{u.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">产品描述</label>
                <textarea
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all h-24 resize-none"
                  placeholder="简述产品的核心价值和目标..."
                  value={newProduct.description}
                  onChange={e => setNewProduct({ ...newProduct, description: e.target.value })}
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t">
              <button
                className="px-5 py-2 text-gray-600 font-bold hover:bg-white rounded-xl transition-all"
                onClick={() => setShowAdd(false)}
              >
                取消
              </button>
              <button
                className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-md active:scale-95 transition-all"
                onClick={handleAddProduct}
              >
                立即创建
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="relative max-w-md">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="搜索产品资产..."
          className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-50 focus:border-blue-500 transition-all"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array(3).fill(0).map((_, i) => (
            <div key={i} className="h-64 bg-gray-100 animate-pulse rounded-2xl"></div>
          ))
        ) : filteredProducts.length === 0 ? (
          <div className="col-span-full py-20 text-center">
            <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-gray-50 mb-4">
              <Package size={40} className="text-gray-300" />
            </div>
            <p className="text-gray-500 text-xl font-medium">暂无匹配的产品资产</p>
          </div>
        ) : filteredProducts.map(product => {
          const progress = product.total_reqs > 0
            ? Math.round((product.completed_reqs / product.total_reqs) * 100)
            : 0;

          return (
            <div
              key={product.id}
              onClick={() => router.push(`/products/${product.id}/dashboard`)}
              className="group bg-white border-2 border-transparent hover:border-blue-500/20 rounded-3xl p-7 hover:shadow-[0_20px_50px_rgba(59,130,246,0.12)] transition-all duration-300 flex flex-col justify-between cursor-pointer relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50/50 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500"></div>

              <div className="relative z-10">
                <div className="flex items-start justify-between mb-6">
                  <div className="h-14 w-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white group-hover:scale-110 group-hover:rotate-3 shadow-sm transition-all duration-300">
                    <Package size={28} />
                  </div>
                  <div className="flex gap-2">
                    <span className={`px-3 py-1.5 text-[11px] font-bold rounded-xl border-2 tracking-wide ${getStatusColor(product.status)}`}>
                      {product.status}
                    </span>
                  </div>
                </div>

                <h3 className="text-2xl font-black text-gray-900 mb-2 group-hover:text-blue-600 transition-colors leading-tight">{product.name}</h3>
                <p className="text-gray-500 text-sm line-clamp-2 mb-8 leading-relaxed font-medium">
                  {product.description || "为更高效的协作而生"}
                </p>

                <div className="mb-8">
                  {product.active_iteration_name ? (
                    <div className="flex items-center gap-3 px-4 py-3 bg-indigo-50/80 backdrop-blur-sm border border-indigo-100/50 rounded-2xl">
                      <div className="h-8 w-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
                        <GitBranch size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest leading-none mb-1">活跃迭代</div>
                        <div className="text-sm font-bold text-indigo-700 truncate">{product.active_iteration_name}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl opacity-60">
                      <Clock size={16} className="text-gray-400" />
                      <div className="text-xs font-bold text-gray-400 italic">蓄势待发 · 暂无活跃迭代</div>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-6 pt-6 border-t border-gray-100 relative z-10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center text-sm font-black text-blue-600 shadow-sm">
                      {product.owner_name?.[0] || 'U'}
                    </div>
                    <div className="text-left">
                      <div className="text-[10px] font-black text-gray-300 uppercase leading-none tracking-widest mb-1.3">负责人</div>
                      <div className="text-xs font-extrabold text-gray-700">{product.owner_name || "未指派"}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-3">
                      {Array.from({ length: Math.min(4, product.formal_members || 1) }).map((_, i) => (
                        <div
                          key={i}
                          className="h-8 w-8 rounded-full bg-white border-2 border-white ring-1 ring-gray-100 flex items-center justify-center text-[10px] font-black text-gray-400 hover:-translate-y-1 transition-transform cursor-pointer shadow-sm"
                          title="团队成员"
                        >
                          {String.fromCharCode(65 + i)}
                        </div>
                      ))}
                    </div>
                    {product.formal_members > 0 && (
                      <div className="text-[10px] font-black text-gray-400 bg-gray-50 px-2 py-1 rounded-lg border border-gray-100">
                        +{product.formal_members}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50/50 rounded-xl text-[10px] font-bold text-gray-400">
                    <Clock size={12} />
                    <span>{product.created_at?.split(' ')[0]} 创建</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Pre-process member_ids string to array
                        const mIds = product.member_ids ? product.member_ids.split(',').map(id => parseInt(id)) : [];
                        setEditingProduct({ ...product, member_ids: mIds });
                      }}
                      className="h-9 w-9 flex items-center justify-center text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all border border-transparent hover:border-blue-100 shadow-sm hover:shadow-blue-100/20"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteProduct(product.id); }}
                      className="h-9 w-9 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all border border-transparent hover:border-red-100 shadow-sm hover:shadow-red-100/20"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {editingProduct && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b flex items-center justify-between bg-blue-50 text-blue-700">
              <h3 className="text-xl font-bold">编辑产品</h3>
              <button onClick={() => setEditingProduct(null)}><Plus size={24} className="rotate-45" /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">产品名称 *</label>
                <input
                  className="w-full p-2.5 border border-gray-200 rounded-lg"
                  value={editingProduct.name}
                  onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">负责人 *</label>
                  <select
                    className="w-full p-2.5 border border-gray-200 rounded-lg bg-white"
                    value={editingProduct.owner_id}
                    onChange={e => setEditingProduct({ ...editingProduct, owner_id: parseInt(e.target.value) })}
                  >
                    <option value={0}>请选择...</option>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">产品状态</label>
                  <select
                    className="w-full p-2.5 border border-gray-200 rounded-lg bg-white"
                    value={editingProduct.status}
                    onChange={e => setEditingProduct({ ...editingProduct, status: e.target.value })}
                  >
                    <option value="进行中">进行中</option>
                    <option value="规划中">规划中</option>
                    <option value="已完成">已完成</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">团队成员</label>
                <div className="grid grid-cols-2 gap-2 p-3 border border-gray-200 rounded-lg max-h-40 overflow-y-auto">
                  {users.map(u => (
                    <label key={u.id} className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-1 rounded transition-colors text-sm">
                      <input
                        type="checkbox"
                        className="rounded text-blue-600 focus:ring-blue-500"
                        checked={editingProduct.member_ids?.includes(u.id)}
                        onChange={e => {
                          const ids = editingProduct.member_ids || []
                          if (e.target.checked) setEditingProduct({ ...editingProduct, member_ids: [...ids, u.id] })
                          else setEditingProduct({ ...editingProduct, member_ids: ids.filter((id: number) => id !== u.id) })
                        }}
                      />
                      <span>{u.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">产品描述</label>
                <textarea
                  className="w-full p-2.5 border border-gray-200 rounded-lg h-24 resize-none"
                  value={editingProduct.description}
                  onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })}
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t">
              <button className="px-5 py-2 text-gray-600 font-bold" onClick={() => setEditingProduct(null)}>取消</button>
              <button className="px-5 py-2 bg-blue-600 text-white font-bold rounded-xl" onClick={handleUpdateProduct}>保存修改</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
