"use client"

import React, { useEffect, useState, use } from "react"
import {
    Search, Plus, Lightbulb, Trash2, Edit2, Filter, SortAsc
} from "lucide-react"
import { useAuth } from "../../../../../hooks/use-auth"

type Requirement = {
    id: number
    product_id: number
    iteration_id: number | null
    title: string
    description: string
    status: string
    priority: string
    creator_id: number
    creator_name: string
    created_at: string
}

type UserType = {
    id: number
    name: string
    role: string
}

export default function BacklogPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: productId } = use(params)
    const { checkPermission } = useAuth()
    const [requirements, setRequirements] = useState<Requirement[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState("")
    const [showAdd, setShowAdd] = useState(false)
    const [editingReq, setEditingReq] = useState<Requirement | null>(null)
    const [newReq, setNewReq] = useState({ title: "", description: "", priority: "中" })

    const fetchData = async () => {
        if (typeof window === 'undefined') return
        setLoading(true)
        try {
            const token = window.localStorage.getItem("token")
            const res = await fetch(`http://localhost:3001/api/requirements?productId=${productId}&unassigned=true`, {
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()
            if (res.ok && data.success) setRequirements(data.data || [])
        } catch (e) {
            console.error(e)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchData()
    }, [])

    const handleAddReq = async () => {
        if (!newReq.title) return alert("请输入需求标题")
        try {
            const token = window.localStorage.getItem("token")
            const res = await fetch("http://localhost:3001/api/requirements", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ ...newReq, product_id: parseInt(productId) })
            })
            if (res.ok) {
                setShowAdd(false)
                setNewReq({ title: "", description: "", priority: "中" })
                fetchData()
            }
        } catch (e) { console.error(e) }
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
                fetchData()
            }
        } catch (e) { console.error(e) }
    }

    const getPriorityColor = (p: string) => {
        switch (p) {
            case "高": return "text-red-600 bg-red-50 border-red-100"
            case "中": return "text-amber-600 bg-amber-50 border-amber-100"
            default: return "text-blue-600 bg-blue-50 border-blue-100"
        }
    }

    const filtered = requirements.filter(r =>
        r.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.description?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">需求池 (Backlog)</h2>
                    <p className="text-gray-500 mt-1">管理未排期的产品需求，进行长线规划</p>
                </div>
                {checkPermission('create_requirement') && (
                    <button
                        onClick={() => setShowAdd(true)}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-200 active:scale-95"
                    >
                        <Plus size={20} />
                        收集新需求
                    </button>
                )}
            </div>

            <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border shadow-sm">
                <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                        type="text"
                        placeholder="搜索 Backlog 中的需求..."
                        className="w-full pl-11 pr-4 py-2.5 bg-transparent focus:outline-none text-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="h-8 w-[1px] bg-gray-100"></div>
                <button className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-50 rounded-lg transition-all">
                    <Filter size={16} />
                    筛选
                </button>
                <button className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-50 rounded-lg transition-all">
                    <SortAsc size={16} />
                    优先级排序
                </button>
            </div>

            <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-50/50 border-b border-gray-100">
                            <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">需求标题</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">优先级</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">创建者</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">操作</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {loading ? (
                            Array(5).fill(0).map((_, i) => (
                                <tr key={i} className="animate-pulse">
                                    <td colSpan={4} className="px-6 py-6"><div className="h-4 bg-gray-100 rounded w-full"></div></td>
                                </tr>
                            ))
                        ) : filtered.length === 0 ? (
                            <tr>
                                <td colSpan={4} className="px-6 py-20 text-center">
                                    <Lightbulb size={48} className="mx-auto text-gray-200 mb-4" />
                                    <p className="text-gray-400 font-medium">需求池空空如也，快去收集一些伟大的想法吧</p>
                                </td>
                            </tr>
                        ) : filtered.map(req => (
                            <tr key={req.id} className="hover:bg-gray-50/50 transition-colors group">
                                <td className="px-6 py-4">
                                    <div>
                                        <div className="font-bold text-gray-900 group-hover:text-indigo-600 transition-colors cursor-pointer">{req.title}</div>
                                        <div className="text-xs text-gray-500 mt-1 line-clamp-1">{req.description || "暂无详细描述"}</div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <span className={`px-2 py-0.5 text-[10px] font-black rounded-full border ${getPriorityColor(req.priority)}`}>
                                        {req.priority}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2 text-[10px] font-bold text-gray-500">
                                        <div className="h-6 w-6 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                                            {req.creator_name?.[0] || "U"}
                                        </div>
                                        <div>
                                            <div>{req.creator_name || "未知"}</div>
                                            <div className="text-[8px] text-gray-300 font-medium uppercase tracking-tighter">{req.created_at.split(' ')[0]}</div>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        {checkPermission('edit_requirement') && (
                                            <button
                                                onClick={() => setEditingReq(req)}
                                                className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                            >
                                                <Edit2 size={16} />
                                            </button>
                                        )}
                                        {checkPermission('delete_requirement') && (
                                            <button className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
                                                <Trash2 size={16} />
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {showAdd && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="px-6 py-4 border-b flex items-center justify-between bg-gray-50">
                            <h3 className="text-xl font-bold text-gray-900">收集新需求</h3>
                            <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                <Plus size={24} className="rotate-45" />
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-gray-700">需求标题 *</label>
                                <input
                                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                                    placeholder="简洁清晰地描述需求..."
                                    value={newReq.title}
                                    onChange={e => setNewReq({ ...newReq, title: e.target.value })}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-gray-700">优先级</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {['低', '中', '高'].map(p => (
                                        <button
                                            key={p}
                                            onClick={() => setNewReq({ ...newReq, priority: p })}
                                            className={`py-2 text-sm font-bold rounded-xl border transition-all ${newReq.priority === p ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-500 border-gray-200 hover:border-indigo-200'
                                                }`}
                                        >
                                            {p}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-gray-700">需求描述</label>
                                <textarea
                                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-24 resize-none"
                                    placeholder="详细说明需求的背景、价值和验收标准..."
                                    value={newReq.description}
                                    onChange={e => setNewReq({ ...newReq, description: e.target.value })}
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
                                className="px-5 py-2 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 shadow-md active:scale-95 transition-all"
                                onClick={handleAddReq}
                            >
                                加入需求池
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {editingReq && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="px-6 py-4 border-b flex items-center justify-between bg-indigo-50 text-indigo-700">
                            <h3 className="text-xl font-bold">编辑 Backlog 需求</h3>
                            <button onClick={() => setEditingReq(null)}><Plus size={24} className="rotate-45" /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-gray-700">需求标题 *</label>
                                <input
                                    className="w-full p-3 border border-gray-200 rounded-xl"
                                    value={editingReq.title}
                                    onChange={e => setEditingReq({ ...editingReq, title: e.target.value })}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-gray-700">优先级</label>
                                <select
                                    className="w-full p-3 border border-gray-200 rounded-xl bg-white outline-none"
                                    value={editingReq.priority}
                                    onChange={e => setEditingReq({ ...editingReq, priority: e.target.value })}
                                >
                                    <option value="低">低</option>
                                    <option value="中">中</option>
                                    <option value="高">高</option>
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-gray-700">需求描述</label>
                                <textarea
                                    className="w-full p-3 border border-gray-200 rounded-xl h-24 resize-none"
                                    value={editingReq.description}
                                    onChange={e => setEditingReq({ ...editingReq, description: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t">
                            <button className="px-5 py-2 text-gray-600 font-bold" onClick={() => setEditingReq(null)}>取消</button>
                            <button className="px-5 py-2 bg-indigo-600 text-white font-bold rounded-xl" onClick={handleUpdateReq}>保存修改</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
