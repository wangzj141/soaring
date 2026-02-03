"use client"

import React, { useEffect, useState, use } from "react"
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Lightbulb,
  Users,
  ArrowRight,
  TrendingUp,
  History,
  GitBranch,
  Plus,
  BellRing,
  Check,
  X as CloseIcon,
  ChevronRight,
  Calendar,
  User,
  Layout
} from "lucide-react"
import Link from "next/link"

type Stats = {
  myTasks: number
  myBugs: number
  system: {
    products: number
    requirements: number
    users: number
  }
}

type Activity = {
  id: number
  user_name: string
  module: string
  action: string
  content: string
  created_at: string
}

type Task = {
  id: number
  title: string
  status: string
  priority: string
  due_date: string
  product_name: string
  iteration_name: string
  planned_completion_date?: string
  is_delayed?: number
  assignee_name?: string
}

type Bug = {
  id: number
  title: string
  status: string
  severity: string
  priority: string
  product_name: string
  created_at: string
  assignee_name?: string
  status_updated_at: string
}

export default function DashboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: productId } = use(params)
  const [stats, setStats] = useState<Stats | null>(null)
  const [activities, setActivities] = useState<Activity[]>([])
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [stagnantBugs, setStagnantBugs] = useState<Bug[]>([])

  // My Work & Approvals
  const [myTasks, setMyTasks] = useState<Task[]>([])
  const [myBugs, setMyBugs] = useState<Bug[]>([])
  const [changeRequests, setChangeRequests] = useState<any[]>([])
  const [overdueTasks, setOverdueTasks] = useState<Task[]>([])

  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    if (typeof window === 'undefined') return
    try {
      const userStr = window.localStorage.getItem("currentUser")
      let user = currentUser
      if (userStr) {
        user = JSON.parse(userStr)
        setCurrentUser(user)
      }

      const token = window.localStorage.getItem("token")
      const headers = { Authorization: `Bearer ${token}` }

      // 1. Fetch Basic Dashboard Stats
      const [resStats, resActs, resBugs] = await Promise.all([
        fetch(`http://localhost:3001/api/dashboard/stats?productId=${productId}`, { headers }).then(r => r.ok ? r.json() : { success: false }),
        fetch(`http://localhost:3001/api/activities?productId=${productId}`, { headers }).then(r => r.ok ? r.json() : { success: false }),
        fetch(`http://localhost:3001/api/bugs?productId=${productId}&status!=已关闭`, { headers }).then(r => r.ok ? r.json() : { success: false })
      ])

      if (resStats.success) {
        setStats(resStats.data)
        // Extract overdue tasks from stats.data
        if (resStats.data.overdueTasks) {
          setOverdueTasks(resStats.data.overdueTasks)
        }
      }
      if (resActs.success) setActivities(resActs.data.slice(0, 8))
      if (resBugs.success) {
        const stagnant = (resBugs.data || []).filter((b: any) => {
          const diff = new Date().getTime() - new Date(b.status_updated_at).getTime()
          return diff > (2 * 24 * 60 * 60 * 1000)
        }).slice(0, 3)
        setStagnantBugs(stagnant)
      }

      // 2. Fetch My Work (Filtered by Product)
      const [resMyTasks, resMyBugs] = await Promise.all([
        fetch(`http://localhost:3001/api/tasks?assigneeId=me&productId=${productId}`, { headers }).then(r => r.ok ? r.json() : { success: false }),
        fetch(`http://localhost:3001/api/bugs?assigneeId=me&productId=${productId}`, { headers }).then(r => r.ok ? r.json() : { success: false })
      ])

      if (resMyTasks.success) setMyTasks(resMyTasks.data || [])
      if (resMyBugs.success) setMyBugs(resMyBugs.data || [])

      // 3. Fetch Change Requests (If Manager)
      const role = user?.role
      if (role === '管理员' || role === '产品经理') {
        const resCR = await fetch(`http://localhost:3001/api/change-requests?productId=${productId}`, { headers }).then(r => r.ok ? r.json() : { success: false })
        if (resCR.success) setChangeRequests(resCR.data.filter((r: any) => r.status === '待审批'))
      }

    } catch (e) {
      console.error("Dashboard fetch failed", e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(fetchData, 150)
    return () => clearTimeout(timer)
  }, [])

  const handleApproval = async (id: number, action: 'approve' | 'reject') => {
    const token = window.localStorage.getItem("token")
    try {
      const res = await fetch(`http://localhost:3001/api/change-requests/${id}/${action}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        fetchData()
      }
    } catch (e) { }
  }

  const getBugDuration = (updatedAt: string) => {
    const diff = new Date().getTime() - new Date(updatedAt).getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    if (days === 0) return "今日更新"
    if (days === 1) return "停滞 1 天"
    return `停滞 ${days} 天`
  }

  const getPriorityColor = (p: string) => {
    switch (p) {
      case '紧急': return 'text-red-600 bg-red-50 border-red-100'
      case '高': return 'text-orange-600 bg-orange-50 border-orange-100'
      case '中': return 'text-blue-600 bg-blue-50 border-blue-100'
      default: return 'text-gray-600 bg-gray-50 border-gray-100'
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">产品驾驶舱</h2>
          <p className="text-gray-500 mt-1">
            实时监控研发指标，驱动价值交付
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-500 font-medium bg-white px-4 py-2 border rounded-xl shadow-sm">
          <Clock size={16} />
          {new Date().toLocaleDateString('zh-CN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {/* 1. Approval Center (Top Priority) */}
      {(currentUser?.role === '管理员' || currentUser?.role === '产品经理') && (
        <div className="bg-amber-50 border border-amber-100 rounded-[2rem] p-8 animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-black text-amber-900 flex items-center gap-3">
              <BellRing size={24} className="text-amber-600" />
              变更审批中心
            </h2>
            {changeRequests.length > 0 && (
              <span className="px-3 py-1 bg-amber-200 text-amber-800 text-[10px] font-black rounded-full animate-bounce">
                {changeRequests.length} 条待处理
              </span>
            )}
          </div>

          {changeRequests.length === 0 ? (
            <div className="bg-white/50 border border-dashed border-amber-200 rounded-3xl p-10 text-center">
              <Check className="mx-auto text-amber-200 mb-4" size={48} />
              <p className="text-amber-800/60 font-black text-sm uppercase tracking-widest">当前无待处理申请</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {changeRequests.map(req => (
                <div key={req.id} className="bg-white rounded-2xl p-5 shadow-sm border border-amber-50 group hover:shadow-md transition-all">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-[10px] font-black text-amber-600 bg-amber-50 px-2 py-1 rounded-lg uppercase tracking-wider">
                      {req.field_name === 'estimated_hours' ? '工时变更' : '时间变更'}
                    </span>
                    <span className="text-[10px] font-bold text-gray-400">{req.created_at?.split(' ')[0]}</span>
                  </div>
                  <h4 className="font-bold text-gray-900 mb-1 truncate">{req.task_title}</h4>
                  <div className="text-xs font-black text-gray-400 mb-3 flex items-center gap-2">
                    <span className="line-through">{req.old_value}</span>
                    <ChevronRight size={12} />
                    <span className="text-amber-600">{req.new_value}</span>
                  </div>
                  <div className="text-xs bg-gray-50 p-3 rounded-xl text-gray-600 mb-4 line-clamp-2 italic font-medium">
                    原因: {req.reason}
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                      <User size={10} /> {req.requester_name}
                    </span>
                    <div className="flex gap-2">
                      <button onClick={() => handleApproval(req.id, 'reject')} title="拒绝" className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"><CloseIcon size={18} /></button>
                      <button onClick={() => handleApproval(req.id, 'approve')} className="flex items-center gap-1.5 bg-amber-600 text-white px-4 py-2 rounded-xl text-xs font-black hover:bg-amber-700 transition-all shadow-md active:scale-95"><Check size={16} /> 通过</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. My Work Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* My Tasks */}
        <div className="space-y-4">
          <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
            <CheckCircle2 className="text-blue-600" size={20} />
            我的任务 (本产品)
          </h2>
          <div className="space-y-3">
            {myTasks.length === 0 ? (
              <div className="bg-white rounded-3xl border border-gray-100 p-8 text-center text-gray-400 font-medium">
                暂无分配给您的任务
              </div>
            ) : (
              myTasks.map(task => (
                <div key={task.id} className="group bg-white border border-gray-100 p-5 rounded-3xl hover:shadow-xl hover:border-blue-100 transition-all cursor-pointer">
                  <div className="flex items-start justify-between mb-3">
                    <span className={`px-2 py-0.5 text-[10px] font-black rounded-lg border ${getPriorityColor(task.priority)}`}>
                      {task.priority || '中'}
                    </span>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400">
                      <Calendar size={12} />
                      {task.due_date || '未设置截止'}
                    </div>
                  </div>
                  <h3 className="font-black text-gray-800 mb-2 truncate group-hover:text-blue-600 transition-colors">
                    {task.title}
                  </h3>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[10px] font-bold text-gray-500">
                      <span className="text-gray-400">{task.iteration_name}</span>
                    </div>
                    <div className="text-[10px] font-black text-blue-600 bg-blue-50 px-2 py-1 rounded-lg">
                      {task.status}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* My Bugs */}
        <div className="space-y-4">
          <h2 className="text-lg font-black text-gray-900 flex items-center gap-2">
            <AlertCircle className="text-red-600" size={20} />
            我的缺陷 (本产品)
          </h2>
          <div className="space-y-3">
            {myBugs.length === 0 ? (
              <div className="bg-white rounded-3xl border border-gray-100 p-8 text-center text-gray-400 font-medium">
                暂无分配给您的缺陷
              </div>
            ) : (
              myBugs.map(bug => (
                <div key={bug.id} className="group bg-white border border-gray-100 p-5 rounded-3xl hover:shadow-xl hover:border-red-100 transition-all cursor-pointer">
                  <div className="flex items-start justify-between mb-3">
                    <span className={`px-2 py-0.5 text-[10px] font-black rounded-lg border ${bug.severity === '致命' ? 'text-red-600 bg-red-50 border-red-100' : 'text-orange-600 bg-orange-50 border-orange-100'}`}>
                      {bug.severity}
                    </span>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400">
                      <Clock size={12} />
                      {bug.created_at?.split(' ')[0]}
                    </div>
                  </div>
                  <h3 className="font-black text-gray-800 mb-2 truncate group-hover:text-red-600 transition-colors">
                    {bug.title}
                  </h3>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black text-gray-400 bg-gray-50 px-2 py-1 rounded-lg uppercase tracking-widest">{bug.status}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-indigo-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg shadow-indigo-100">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-white/20 rounded-lg"><Lightbulb size={24} /></div>
            <span className="text-xs font-bold bg-white/20 px-2 py-1 rounded-md">待规划</span>
          </div>
          <div className="text-4xl font-black mb-1">{(stats as any)?.backlogCount ?? 0}</div>
          <p className="text-indigo-100 text-sm">需求池待办项</p>
          <Link href={`/products/${productId}/backlog`} className="mt-4 flex items-center gap-1 text-xs font-bold hover:gap-2 transition-all">
            前往规划 <ArrowRight size={14} />
          </Link>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-green-50 text-green-600 rounded-lg"><TrendingUp size={24} /></div>
            <span className="text-xs font-bold text-gray-400">系统概览</span>
          </div>
          <div className="text-4xl font-black text-gray-900 mb-1">{stats?.system.requirements ?? 0}</div>
          <p className="text-gray-500 text-sm">本产品全量需求</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Active Iteration Snapshot */}
          {(stats as any)?.activeIteration ? (
            <div className="bg-white border border-blue-100 rounded-3xl p-8 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-6 opacity-5">
                <GitBranch size={120} />
              </div>
              <div className="flex justify-between items-start mb-6 relative">
                <div>
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-full uppercase tracking-widest mb-2 inline-block">当前活跃迭代</span>
                  <h3 className="text-2xl font-black text-gray-900 mt-1">{(stats as any).activeIteration.name}</h3>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-gray-900">{(stats as any).activeIteration.end_date} 交付</div>
                  <div className="text-xs text-gray-500 mt-1">剩余时长：逾期或接近</div>
                </div>
              </div>

              <div className="space-y-4 relative">
                <div className="flex justify-between text-sm font-bold">
                  <span className="text-gray-500">迭代达成率（工时）</span>
                  <span className="text-blue-600">{Math.round(((stats as any).activeIteration.completed_hours / ((stats as any).activeIteration.total_hours || 1)) * 100)}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-4">
                  <div
                    className="bg-blue-600 h-4 rounded-full shadow-lg shadow-blue-100 transition-all duration-1000"
                    style={{ width: `${Math.round(((stats as any).activeIteration.completed_hours / ((stats as any).activeIteration.total_hours || 1)) * 100)}%` }}
                  ></div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-3xl p-12 text-center border border-dashed border-gray-200">
              <GitBranch className="mx-auto text-gray-300 mb-4" size={48} />
              <h4 className="text-lg font-bold text-gray-900">暂无活跃迭代</h4>
              <p className="text-sm text-gray-500 mt-2">产品经理尚未开启本周期的新迭代规划</p>
              <Link href={`/products/${productId}/iterations`} className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-bold hover:bg-gray-100 transition-all">
                前往迭代管理 <Plus size={16} />
              </Link>
            </div>
          )}

          <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <History size={20} className="text-blue-600" />
              产品专属动态
            </h3>
            <div className="bg-white border border-gray-100 rounded-3xl shadow-sm overflow-hidden">
              <div className="divide-y divide-gray-50">
                {activities.length === 0 ? (
                  <div className="p-20 text-center text-gray-400">暂无活动记录</div>
                ) : activities.map(act => (
                  <div key={act.id} className="p-5 flex items-start gap-4 hover:bg-gray-50 transition-colors">
                    <div className="h-10 w-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-bold flex-shrink-0">
                      {act.user_name?.[0] || "U"}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-gray-900">{act.user_name}</span>
                        <span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">{act.created_at?.split(' ')[1]}</span>
                      </div>
                      <p className="text-sm text-gray-600">
                        <span className="font-semibold text-blue-600">[{act.module}]</span> {act.content}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          {/* Delay Risk Tracking */}
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Clock size={20} className="text-amber-500" />
              延期风险追踪 (任务/缺陷)
            </h3>
            <div className="bg-white border border-amber-50 rounded-3xl p-6 shadow-sm space-y-4">
              {overdueTasks.length === 0 ? (
                <div className="py-8 text-center text-gray-400">
                  <CheckCircle2 size={32} className="mx-auto text-green-100 mb-2" />
                  <p className="text-xs font-medium">当前无逾期延期任务</p>
                </div>
              ) : overdueTasks.map(task => (
                <div key={task.id} className="p-3 bg-amber-50/30 rounded-2xl border border-amber-50 hover:bg-amber-50/50 transition-all group">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-[10px] font-black text-amber-600 bg-amber-50 px-2 py-1 rounded-lg uppercase tracking-wider">
                      预期 {(task as any).planned_completion_date}
                    </span>
                    <span className="text-[10px] font-bold text-gray-400 capitalize">{(task as any).type === 'bug' ? '缺陷' : '任务'} · {task.status}</span>
                  </div>
                  <h4 className="text-sm font-bold text-gray-900 line-clamp-1 group-hover:text-amber-600 transition-colors">{task.title}</h4>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-1.5">
                      <div className="h-5 w-5 rounded-md bg-white border border-amber-100 flex items-center justify-center text-[10px] font-bold text-amber-600">
                        {task.assignee_name?.[0] || "?"}
                      </div>
                      <span className="text-[10px] text-gray-500 font-medium">{task.assignee_name || "待认领"}</span>
                    </div>
                    <span className="text-[10px] font-bold text-rose-500 flex items-center gap-1">
                      <AlertCircle size={10} /> 已延期
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Stagnant Bugs Monitoring */}
          <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <AlertCircle size={20} className="text-red-500" />
              停滞风险监控
            </h3>
            <div className="bg-white border border-red-50 rounded-3xl p-6 shadow-sm space-y-4">
              {stagnantBugs.length === 0 ? (
                <div className="py-8 text-center text-gray-400">
                  <CheckCircle2 size={32} className="mx-auto text-green-100 mb-2" />
                  <p className="text-xs font-medium">当前无长周期停滞缺陷</p>
                </div>
              ) : stagnantBugs.map(bug => (
                <div key={bug.id} className="p-3 bg-red-50/30 rounded-2xl border border-red-50 hover:bg-red-50/50 transition-all group">
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-black text-red-600 px-2 py-0.5 bg-red-100 rounded-md uppercase tracking-wider">
                      {getBugDuration(bug.status_updated_at)}
                    </span>
                    <span className="text-[10px] font-bold text-gray-400">{bug.status}</span>
                  </div>
                  <h4 className="text-sm font-bold text-gray-900 line-clamp-1 group-hover:text-red-600 transition-colors">{bug.title}</h4>
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-1.5">
                      <div className="h-5 w-5 rounded-md bg-gray-100 flex items-center justify-center text-[10px] font-bold">
                        {bug.assignee_name?.[0] || "U"}
                      </div>
                      <span className="text-[10px] text-gray-500 font-medium">{bug.assignee_name || "待分配"}</span>
                    </div>
                    <ArrowRight size={12} className="text-gray-300 group-hover:text-red-600 group-hover:translate-x-1 transition-all" />
                  </div>
                </div>
              ))}
              <div className="pt-2 text-center text-[10px] text-gray-400 font-bold uppercase tracking-widest border-t border-red-50/50">
                阈值：状态未更新 {'>'} 48 小时
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
              <Users size={20} className="text-indigo-600" />
              产品团队
            </h3>
            <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-6">
              <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                <p className="text-xs text-indigo-700 leading-relaxed font-medium">
                  当前处于以产品为中心的管理模式。所有动态与统计仅针对 **当前选择的产品** 生效。
                </p>
              </div>

              <div className="space-y-4">
                <div className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">关键角色</div>
                <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl transition-all">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-white border shadow-sm flex items-center justify-center text-xs font-bold text-indigo-600">PM</div>
                    <span className="text-sm font-bold text-gray-700">项目负责人</span>
                  </div>
                  <span className="text-xs text-gray-400">ID: {(stats as any)?.system?.owner_id || 1}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
