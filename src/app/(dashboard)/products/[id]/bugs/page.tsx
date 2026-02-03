"use client"

import React, { useEffect, useState, use } from "react"
import {
    Search, Plus, Bug, Trash2, Edit2, Filter, SortAsc, AlertCircle, CheckCircle2, Clock,
    Paperclip, Upload, Play, X, ChevronLeft, ChevronRight
} from "lucide-react"

type BugItem = {
    id: number
    product_id: number
    iteration_id: number | null
    title: string
    description: string
    steps: string
    severity: string
    priority: string
    status: string
    creator_id: number
    creator_name: string
    assignee_id: number | null
    assignee_name: string | null
    created_at: string
    attachments?: string
}

type UserType = {
    id: number
    name: string
    role: string
}

export default function BugPoolPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: productId } = use(params)
    const [bugs, setBugs] = useState<BugItem[]>([])
    const [users, setUsers] = useState<UserType[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState("")
    const [showAdd, setShowAdd] = useState(false)
    const [editingBug, setEditingBug] = useState<BugItem | null>(null)
    const [newBug, setNewBug] = useState({
        title: "",
        description: "",
        severity: "一般",
        priority: "中",
        status: "待处理",
        assignee_id: "" as string | number
    })

    const [previewMedia, setPreviewMedia] = useState<{ urls: string[], index: number } | null>(null)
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
            const [resBugs, resUsers] = await Promise.all([
                fetch(`http://localhost:3001/api/bugs?productId=${productId}&unassigned=true`, {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                fetch(`http://localhost:3001/api/users`, {
                    headers: { Authorization: `Bearer ${token}` }
                })
            ])

            const dataBugs = await resBugs.json()
            const dataUsers = await resUsers.json()

            if (resBugs.ok && dataBugs.success) setBugs(dataBugs.data || [])
            if (resUsers.ok && dataUsers.success) setUsers(dataUsers.data || [])
        } catch (e) {
            console.error(e)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchData()
    }, [])

    const handleAddBug = async () => {
        if (!newBug.title) return alert("请输入缺陷标题")
        try {
            const token = window.localStorage.getItem("token")
            const res = await fetch("http://localhost:3001/api/bugs", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...newBug,
                    product_id: parseInt(productId),
                    assignee_id: newBug.assignee_id ? parseInt(newBug.assignee_id as string) : null,
                    attachments: JSON.stringify(newAttachments)
                })
            })
            if (res.ok) {
                setShowAdd(false)
                setNewBug({ title: "", description: "", severity: "一般", priority: "中", status: "待处理", assignee_id: "" })
                setNewAttachments([])
                fetchData()
            }
        } catch (e) { console.error(e) }
    }

    const handleUpdateBug = async () => {
        if (!editingBug) return
        try {
            const token = window.localStorage.getItem("token")
            const res = await fetch(`http://localhost:3001/api/bugs/${editingBug.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    ...editingBug,
                    assignee_id: editingBug.assignee_id ? parseInt(editingBug.assignee_id as any) : null
                })
            })
            if (res.ok) {
                setEditingBug(null)
                fetchData()
            }
        } catch (e) { console.error(e) }
    }

    const handleDeleteBug = async (id: number) => {
        if (!confirm("确定要删除此缺陷吗？")) return
        try {
            const token = window.localStorage.getItem("token")
            const res = await fetch(`http://localhost:3001/api/bugs/${id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` }
            })
            if (res.ok) fetchData()
        } catch (e) { console.error(e) }
    }

    const handleQuickStatusUpdate = async (id: number, status: string) => {
        try {
            const token = window.localStorage.getItem("token")
            const res = await fetch(`http://localhost:3001/api/bugs/${id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ status })
            })
            if (res.ok) fetchData()
        } catch (e) { console.error(e) }
    }

    const getSeverityColor = (s: string) => {
        switch (s) {
            case "致命": return "text-white bg-red-600 border-red-700 shadow-sm"
            case "严重": return "text-red-600 bg-red-50 border-red-200"
            case "一般": return "text-amber-600 bg-amber-50 border-amber-200"
            default: return "text-blue-600 bg-blue-50 border-blue-200"
        }
    }

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "已完成": return <CheckCircle2 size={12} className="text-green-500" />
            case "进行中": return <Clock size={12} className="text-blue-500" />
            default: return <AlertCircle size={12} className="text-gray-400" />
        }
    }


    const filtered = bugs.filter(b =>
        b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.description?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-extrabold text-gray-900 tracking-tighter">缺陷池 (Bug Backlog)</h2>
                    <p className="text-gray-500 mt-1">集中管理待处理、待分析的线上线下缺陷</p>
                </div>
                <button
                    onClick={() => setShowAdd(true)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-red-200 active:scale-95"
                >
                    <Plus size={20} />
                    报个 Bug
                </button>
            </div>

            <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border shadow-sm">
                <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                        type="text"
                        placeholder="搜索缺陷标题、描述..."
                        className="w-full pl-11 pr-4 py-2.5 bg-transparent focus:outline-none text-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="h-8 w-[1px] bg-gray-100"></div>
                <button className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-50 rounded-lg transition-all">
                    <Filter size={16} />
                    级别筛选
                </button>
            </div>

            <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-gray-50/50 border-b border-gray-100">
                            <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">缺陷详情</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">严重程度</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">证明/附件</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">指派/状态</th>
                            <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">操作</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {loading ? (
                            Array(5).fill(0).map((_, i) => (
                                <tr key={i} className="animate-pulse">
                                    <td colSpan={5} className="px-6 py-6"><div className="h-4 bg-gray-100 rounded w-full"></div></td>
                                </tr>
                            ))
                        ) : filtered.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-20 text-center">
                                    <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                        <CheckCircle2 size={32} className="text-green-500" />
                                    </div>
                                    <p className="text-gray-400 font-medium tracking-tight">目前没有任何待处理的缺陷，系统很健康！</p>
                                </td>
                            </tr>
                        ) : filtered.map(bug => (
                            <tr key={bug.id} className="hover:bg-gray-50/50 transition-colors group">
                                <td className="px-6 py-4">
                                    <div>
                                        <div className="font-bold text-gray-900 group-hover:text-red-600 transition-colors cursor-pointer flex items-center gap-2">
                                            <Bug size={14} className="text-gray-400" />
                                            {bug.title}
                                        </div>
                                        <div className="text-xs text-gray-500 mt-1 line-clamp-1">{bug.description || "暂无详细描述"}</div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-center">
                                    <span className={`px-2 py-0.5 text-[10px] font-black rounded-full border ${getSeverityColor(bug.severity)} uppercase`}>
                                        {bug.severity}
                                    </span>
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
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2 text-[10px] font-bold text-gray-600">
                                            <div className="h-5 w-5 rounded-md bg-gray-100 flex items-center justify-center text-[8px]">
                                                {bug.assignee_name?.[0] || "?"}
                                            </div>
                                            {bug.assignee_name || "未指派"}
                                        </div>
                                        <div className="flex items-center gap-1.5 text-[10px] text-gray-400 font-medium">
                                            {getStatusIcon(bug.status)}
                                            {bug.status}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                        {bug.status !== '已修复' && bug.status !== '已关闭' && (
                                            <button
                                                onClick={() => handleQuickStatusUpdate(bug.id, '已修复')}
                                                className="p-2 text-gray-300 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all"
                                                title="快捷修复"
                                            >
                                                <CheckCircle2 size={16} />
                                            </button>
                                        )}
                                        <button
                                            onClick={() => { setEditingBug(bug); }}
                                            className="p-2 text-gray-300 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                        <button
                                            onClick={() => handleDeleteBug(bug.id)}
                                            className="p-2 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* 新增缺陷弹窗 */}
            {showAdd && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
                        <div className="px-8 py-6 border-b flex items-center justify-between bg-red-50 text-red-700">
                            <h3 className="text-xl font-black">提报新缺陷</h3>
                            <button onClick={() => setShowAdd(false)} className="p-2 hover:bg-white/20 rounded-full"><X size={24} /></button>
                        </div>
                        <div className="p-8 space-y-5 max-h-[70vh] overflow-y-auto">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-gray-700">缺陷标题 *</label>
                                <input
                                    className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-red-500 outline-none transition-all text-sm font-medium"
                                    placeholder="简洁描述问题现象..."
                                    value={newBug.title}
                                    onChange={e => setNewBug({ ...newBug, title: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-bold text-gray-700">严重程度</label>
                                    <select
                                        className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-red-500 outline-none transition-all text-sm font-medium appearance-none"
                                        value={newBug.severity}
                                        onChange={e => setNewBug({ ...newBug, severity: e.target.value })}
                                    >
                                        <option value="致命">致命 (Blocker)</option>
                                        <option value="严重">严重 (Critical)</option>
                                        <option value="一般">一般 (Normal)</option>
                                        <option value="轻微">轻微 (Minor)</option>
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-sm font-bold text-gray-700">指派给</label>
                                    <select
                                        className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-red-500 outline-none transition-all text-sm font-medium appearance-none"
                                        value={newBug.assignee_id}
                                        onChange={e => setNewBug({ ...newBug, assignee_id: e.target.value })}
                                    >
                                        <option value="">待分析</option>
                                        {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                                    </select>
                                </div>
                            </div>

                            {/* Attachment Section */}
                            <div className="p-4 bg-red-50/50 rounded-2xl border border-red-100/50 space-y-3">
                                <label className="text-xs font-black text-red-800 flex items-center justify-between">
                                    <span className="flex items-center gap-2"><Upload size={14} /> 证据上传 (截图/视频)</span>
                                </label>
                                <div className="grid grid-cols-4 gap-2">
                                    {newAttachments.map((url, idx) => (
                                        <div key={url} className="relative aspect-square rounded-lg border border-gray-100 overflow-hidden group bg-gray-50 shadow-sm cursor-pointer" onClick={() => setPreviewMedia({ urls: newAttachments, index: idx })}>
                                            {url.match(/\.(mp4|webm|ogg|mov)$|video/i) ? (
                                                <div className="w-full h-full flex items-center justify-center text-blue-500 bg-blue-50">
                                                    <Play size={16} />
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
                                        {uploading ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div> : <Upload size={16} />}
                                        <span className="text-[10px] mt-1 font-bold">{uploading ? '上传中' : '上传'}</span>
                                        <input type="file" className="hidden" onChange={e => handleFileUpload(e, 'new')} accept="image/*,video/*" />
                                    </label>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-gray-700">详细描述 / 复现步骤</label>
                                <textarea
                                    className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-red-500 outline-none transition-all h-32 resize-none text-sm font-medium"
                                    placeholder="请说明复现环境和具体步骤..."
                                    value={newBug.description}
                                    onChange={e => setNewBug({ ...newBug, description: e.target.value })}
                                />
                            </div>
                        </div>
                        <div className="px-8 py-6 bg-gray-50/50 flex justify-end gap-3 border-t">
                            <button className="px-6 py-2.5 text-red-600 font-bold hover:bg-white rounded-xl transition-all" onClick={() => setShowAdd(false)}>取消</button>
                            <button className="px-8 py-2.5 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 shadow-xl shadow-red-100 active:scale-95 transition-all" onClick={handleAddBug}>立即提报</button>
                        </div>
                    </div>
                </div>
            )}

            {/* 编辑缺陷弹窗 */}
            {editingBug && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
                        <div className="px-8 py-6 border-b flex items-center justify-between bg-blue-50 text-blue-700">
                            <h3 className="text-xl font-black text-gray-900">更新缺陷状态</h3>
                            <button onClick={() => setEditingBug(null)} className="p-2 hover:bg-white rounded-full"><X size={24} /></button>
                        </div>
                        <div className="p-8 space-y-5 max-h-[70vh] overflow-y-auto">
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-gray-700">缺陷标题 *</label>
                                <input
                                    className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium"
                                    value={editingBug.title}
                                    onChange={e => setEditingBug({ ...editingBug, title: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-bold text-gray-700">状态</label>
                                    <select
                                        className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium"
                                        value={editingBug.status}
                                        onChange={e => setEditingBug({ ...editingBug, status: e.target.value })}
                                    >
                                        <option value="待处理">待处理</option>
                                        <option value="复现中">复现中</option>
                                        <option value="进行中">进行中</option>
                                        <option value="已修复">已修复</option>
                                        <option value="已关闭">已关闭</option>
                                        <option value="已拒绝">已拒绝</option>
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-sm font-bold text-gray-700">严重程度</label>
                                    <select
                                        className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium"
                                        value={editingBug.severity}
                                        onChange={e => setEditingBug({ ...editingBug, severity: e.target.value })}
                                    >
                                        <option value="致命">致命 (Blocker)</option>
                                        <option value="严重">严重 (Critical)</option>
                                        <option value="一般">一般 (Normal)</option>
                                        <option value="轻微">轻微 (Minor)</option>
                                    </select>
                                </div>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-bold text-gray-700">指派给</label>
                                <select
                                    className="w-full p-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none transition-all text-sm font-medium"
                                    value={editingBug.assignee_id || ""}
                                    onChange={e => setEditingBug({ ...editingBug, assignee_id: e.target.value ? parseInt(e.target.value) : null })}
                                >
                                    <option value="">未指派</option>
                                    {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                                </select>
                            </div>

                            {/* Attachment Section */}
                            <div className="space-y-3 bg-blue-50/50 p-4 rounded-2xl border border-blue-100/50">
                                <label className="text-xs font-bold text-gray-700 flex items-center gap-2">
                                    <Paperclip size={14} className="text-blue-500" /> 附件证据管理
                                </label>
                                <div className="grid grid-cols-4 gap-2">
                                    {(editingBug.attachments ? JSON.parse(editingBug.attachments) : []).map((url: string, idx: number) => (
                                        <div key={url} className="relative aspect-square rounded-lg border border-gray-100 overflow-hidden group bg-white shadow-sm cursor-pointer" onClick={() => setPreviewMedia({ urls: JSON.parse(editingBug.attachments!), index: idx })}>
                                            {url.match(/\.(mp4|webm|ogg|mov)$|video/i) ? (
                                                <div className="w-full h-full flex items-center justify-center text-blue-500 bg-blue-50">
                                                    <Play size={16} />
                                                </div>
                                            ) : (
                                                <img src={url} className="w-full h-full object-cover" />
                                            )}
                                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity gap-2">
                                                <button onClick={(e) => { e.stopPropagation(); removeAttachment(url, 'edit'); }} className="p-1 bg-red-600 text-white rounded-md hover:bg-red-700"><Trash2 size={12} /></button>
                                            </div>
                                        </div>
                                    ))}
                                    <label className="aspect-square rounded-lg border-2 border-dashed border-gray-200 bg-white flex flex-col items-center justify-center text-gray-400 hover:border-blue-400 hover:text-blue-500 transition-all cursor-pointer shadow-sm">
                                        {uploading ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div> : <Upload size={16} />}
                                        <span className="text-[10px] mt-1 font-bold">追加</span>
                                        <input type="file" className="hidden" onChange={e => handleFileUpload(e, 'edit')} accept="image/*,video/*" />
                                    </label>
                                </div>
                            </div>
                        </div>
                        <div className="px-8 py-6 bg-gray-50/50 flex justify-end gap-3 border-t">
                            <button className="px-6 py-2.5 text-blue-600 font-bold hover:bg-white rounded-xl transition-all" onClick={() => setEditingBug(null)}>取消</button>
                            <button className="px-8 py-2.5 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 shadow-xl shadow-blue-100 active:scale-95 transition-all" onClick={handleUpdateBug}>保存更新</button>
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
