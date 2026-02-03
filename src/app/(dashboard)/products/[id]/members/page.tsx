"use client"

import React, { useEffect, useState, use } from "react"
import Link from "next/link"
import {
    Users, UserPlus, Mail, Shield, Clock, Search, MoreHorizontal,
    LayoutGrid, List, BarChart3, AlertCircle, CheckCircle2, TrendingUp
} from "lucide-react"

type Member = {
    id: number
    username: string
    name: string
    role: string
    last_login: string
}

type MemberStat = {
    id: number;
    name: string;
    role: string;
    last_login: string;
    taskStats: { status: string; count: number; total_hours: number }[];
    bugStats: { status: string; count: number; total_hours: number }[];
}

export default function MembersPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: productId } = use(params)
    const [members, setMembers] = useState<Member[]>([])
    const [stats, setStats] = useState<MemberStat[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState("")
    const [viewMode, setViewMode] = useState<'list' | 'stats'>('list')

    const fetchData = async () => {
        if (typeof window === 'undefined') return
        setLoading(true)
        try {
            const token = window.localStorage.getItem("token")
            // Fetch basic list and stats in parallel
            const [resUsers, resStats] = await Promise.all([
                fetch("http://localhost:3001/api/users", {
                    headers: { Authorization: `Bearer ${token}` }
                }),
                fetch(`http://localhost:3001/api/products/${productId}/member-stats`, {
                    headers: { Authorization: `Bearer ${token}` }
                })
            ])

            const dataUsers = await resUsers.json()
            const dataStats = await resStats.json()

            if (resUsers.ok && dataUsers.success) setMembers(dataUsers.data || [])
            if (resStats.ok && dataStats.success) setStats(dataStats.data || [])
        } catch (e) {
            console.error(e)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchData()
    }, [])

    const filtered = members.filter(m =>
        m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        m.username.toLowerCase().includes(searchTerm.toLowerCase())
    )

    const getRoleBadge = (role: string) => {
        switch (role) {
            case "管理员": return "bg-blue-100 text-blue-700 border-blue-200"
            case "产品经理": return "bg-indigo-100 text-indigo-700 border-indigo-200"
            default: return "bg-gray-100 text-gray-700 border-gray-200"
        }
    }

    // Helper to calculate workload saturation
    const calculateSaturation = (memberStats: MemberStat) => {
        const activeTasks = memberStats.taskStats.filter(s => s.status !== '已完成' && s.status !== '已拒绝')
        const activeBugs = memberStats.bugStats.filter(s => s.status !== '已解决' && s.status !== '已关闭' && s.status !== '已拒绝')

        const totalTaskHours = activeTasks.reduce((acc, curr) => acc + (curr.total_hours || 0), 0)
        const totalBugHours = activeBugs.reduce((acc, curr) => acc + (curr.total_hours || 0), 0)

        const totalActiveHours = totalTaskHours + totalBugHours
        const capacity = 40 // Default 40h capacity
        const ratio = (totalActiveHours / capacity) * 100
        return {
            hours: totalActiveHours,
            percentage: Math.min(Math.round(ratio), 150), // Cap at 150% for display
            color: ratio > 100 ? 'bg-red-500' : ratio > 80 ? 'bg-amber-500' : 'bg-green-500'
        }
    }

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-3">
                        团队工作台
                        <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-xs rounded-full border border-indigo-100">PRODUCT ID: {productId}</span>
                    </h2>
                    <p className="text-gray-500 mt-1">监控团队负荷、任务分配及饱和度指标</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex bg-white border p-1 rounded-xl shadow-sm">
                        <button
                            onClick={() => setViewMode('list')}
                            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${viewMode === 'list' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            <List size={16} /> 成员列表
                        </button>
                        <button
                            onClick={() => setViewMode('stats')}
                            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${viewMode === 'stats' ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            <BarChart3 size={16} /> 工作负荷
                        </button>
                    </div>
                    <Link href="/members" className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-200">
                        <UserPlus size={20} />
                        管理/新增成员
                    </Link>
                </div>
            </div>

            {viewMode === 'list' ? (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-500">
                        <div className="bg-white border rounded-2xl p-6 shadow-sm flex items-center gap-4 border-l-4 border-l-blue-500">
                            <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                                <Users size={24} />
                            </div>
                            <div>
                                <div className="text-2xl font-black text-gray-900">{members.length}</div>
                                <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">活跃成员</div>
                            </div>
                        </div>
                        <div className="bg-white border rounded-2xl p-6 shadow-sm flex items-center gap-4 border-l-4 border-l-indigo-500">
                            <div className="h-12 w-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                <Shield size={24} />
                            </div>
                            <div>
                                <div className="text-2xl font-black text-gray-900">{members.filter(m => m.role === '产品经理').length}</div>
                                <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">产品经理</div>
                            </div>
                        </div>
                        <div className="bg-white border rounded-2xl p-6 shadow-sm flex items-center gap-4 border-l-4 border-l-green-500">
                            <div className="h-12 w-12 rounded-xl bg-green-50 text-green-600 flex items-center justify-center">
                                <TrendingUp size={24} />
                            </div>
                            <div>
                                <div className="text-2xl font-black text-gray-900">{Math.round((stats.filter(s => s.taskStats.some(ts => ts.status === '已完成')).length / (stats.length || 1)) * 100)}%</div>
                                <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">总体进度感</div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden animate-in slide-in-from-bottom-2 duration-500">
                        <div className="p-4 border-b bg-gray-50/30 flex items-center gap-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                <input
                                    type="text"
                                    placeholder="搜索成员姓名、用户名..."
                                    className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-gray-50 bg-gray-50/20">
                                        <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">成员信息</th>
                                        <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-center">角色</th>
                                        <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">最后活跃</th>
                                        <th className="px-6 py-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest text-right">操作</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {loading ? (
                                        Array(3).fill(0).map((_, i) => (
                                            <tr key={i} className="animate-pulse">
                                                <td colSpan={4} className="px-6 py-8"><div className="h-4 bg-gray-100 rounded w-full"></div></td>
                                            </tr>
                                        ))
                                    ) : filtered.map(member => (
                                        <tr key={member.id} className="hover:bg-indigo-50/10 transition-colors group">
                                            <td className="px-6 py-6">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black shadow-lg shadow-indigo-100">
                                                        {member.name[0]}
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">{member.name}</div>
                                                        <div className="text-xs text-gray-500">{member.username}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-6 text-center">
                                                <span className={`px-2.5 py-1 text-[10px] font-black rounded-lg border ${getRoleBadge(member.role)}`}>
                                                    {member.role}
                                                </span>
                                            </td>
                                            <td className="px-6 py-6">
                                                <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
                                                    <Clock size={12} className="text-gray-300" />
                                                    {member.last_login || "从未登录"}
                                                </div>
                                            </td>
                                            <td className="px-6 py-6 text-right">
                                                <button className="p-2 text-gray-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all">
                                                    <MoreHorizontal size={18} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in zoom-in-95 duration-500">
                    {loading ? (
                        Array(3).fill(0).map((_, i) => (
                            <div key={i} className="bg-white border rounded-3xl p-8 h-64 animate-pulse bg-gray-50"></div>
                        ))
                    ) : stats.map(member => {
                        const sat = calculateSaturation(member)
                        const completedTasks = member.taskStats.find(s => s.status === '已完成')?.count || 0
                        const totalTasks = member.taskStats.reduce((acc, curr) => acc + curr.count, 0)
                        const openBugs = member.bugStats.filter(s => s.status !== '已关闭' && s.status !== '已修复').reduce((acc, curr) => acc + curr.count, 0)

                        return (
                            <div key={member.id} className="bg-white border border-gray-100 rounded-3xl p-8 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group">
                                <div className="flex items-start justify-between mb-8">
                                    <div className="flex items-center gap-4">
                                        <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center text-xl font-black shadow-lg shadow-indigo-100">
                                            {member.name[0]}
                                        </div>
                                        <div>
                                            <h4 className="font-black text-gray-900 text-lg group-hover:text-indigo-600 transition-colors">{member.name}</h4>
                                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{member.role}</p>
                                        </div>
                                    </div>
                                    <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${sat.percentage > 100 ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                                        {sat.percentage > 100 ? '超负荷' : '工作中'}
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    {/* Saturation Meter */}
                                    <div className="space-y-2">
                                        <div className="flex justify-between items-end">
                                            <span className="text-xs font-black text-gray-500 uppercase tracking-widest">当前饱和度 (Saturation)</span>
                                            <span className="text-sm font-black text-gray-900">{sat.percentage}% <span className="text-[10px] text-gray-400 font-medium ml-1">/ 40h Cap</span></span>
                                        </div>
                                        <div className="h-3 w-full bg-gray-100 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full transition-all duration-1000 rounded-full ${sat.color}`}
                                                style={{ width: `${sat.percentage}%` }}
                                            />
                                        </div>
                                        <p className="text-[10px] text-gray-400 font-medium">当前活跃任务/缺陷共预计需消耗 <span className="font-bold text-indigo-600">{sat.hours}</span> 个工时</p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100">
                                            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                                                <CheckCircle2 size={12} className="text-green-500" />
                                                任务完成率
                                            </div>
                                            <div className="text-xl font-black text-gray-900">
                                                {totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}%
                                            </div>
                                            <div className="text-[10px] text-gray-400 mt-1">{completedTasks} / {totalTasks} Tasks</div>
                                        </div>
                                        <div className="bg-gray-50/50 p-4 rounded-2xl border border-gray-100">
                                            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                                                <AlertCircle size={12} className="text-red-500" />
                                                待处理缺陷
                                            </div>
                                            <div className="text-xl font-black text-gray-900">
                                                {openBugs}
                                            </div>
                                            <div className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                                                需立即关注
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    })}

                    {stats.length === 0 && !loading && (
                        <div className="col-span-full py-20 text-center text-gray-400 font-bold bg-white border border-dashed rounded-3xl">
                            未发现详细工作统计，请先分配任务给成员
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
