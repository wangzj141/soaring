"use client"

import React, { useEffect, useState, use } from "react"
import {
  Plus, GitBranch, Calendar, X, Trash2, Edit2,
  ChevronRight, Target, CheckCircle2, Bug, Clock, User, Link as LinkIcon, Unlink,
  LayoutDashboard, Search, AlertCircle, Play, Paperclip, Upload, ChevronLeft,
  XCircle, AlertTriangle, Shield, GitBranch as GitIcon, Tag
} from "lucide-react"
import { useAuth } from "../../../../../hooks/use-auth"

type Iteration = {
  id: number; name: string; product_id: number; product_name: string;
  start_date: string; end_date: string; status: string;
  total_hours: number; completed_hours: number;
}

type Requirement = { id: number; title: string; status: string; product_id: number }
type Task = { id: number; title: string; status: string; assignee_name: string; estimated_hours: number; planned_completion_date?: string; due_date?: string; requirement_id?: number | null; is_delayed?: number }
type BugItem = { id: number; title: string; severity: string; status: string; assignee_name?: string; attachments?: string; estimated_hours?: number; planned_completion_date?: string; is_delayed?: number }
type Member = { id: number; name: string }

export default function IterationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: productId } = use(params)
  const { checkPermission } = useAuth()
  const [iterations, setIterations] = useState<Iteration[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)

  const [selectedIter, setSelectedIter] = useState<Iteration | null>(null)
  const [details, setDetails] = useState<{ reqs: Requirement[], tasks: Task[], bugs: BugItem[] }>({ reqs: [], tasks: [], bugs: [] })
  const [unassigned, setUnassigned] = useState<{ reqs: Requirement[], tasks: Task[], bugs: BugItem[] }>({ reqs: [], tasks: [], bugs: [] })

  const [showAddIter, setShowAddIter] = useState(false)
  const [showLinkModal, setShowLinkModal] = useState<'req' | 'task' | 'bug' | null>(null)
  const [showItemModal, setShowItemModal] = useState<{ type: 'req' | 'task' | 'bug', mode: 'create' | 'edit', data?: any } | null>(null)
  const [showReasonModal, setShowReasonModal] = useState<{ taskId: number, field: string, oldVal: any, newVal: any }[] | null>(null)
  const [changeReason, setChangeReason] = useState("")
  const [taskHistory, setTaskHistory] = useState<any[]>([])
  const [showHistoryModal, setShowHistoryModal] = useState<number | null>(null)

  const [activeTab, setActiveTab] = useState<'overview' | 'requirements' | 'tasks' | 'bugs'>('overview')
  const [iterSearch, setIterSearch] = useState("")
  const [newIteration, setNewIteration] = useState({
    name: '',
    product_id: productId,
    start_date: '',
    end_date: '',
    status: '未开始'
  })
  const [editingIter, setEditingIter] = useState<Iteration | null>(null)

  const [itemFormData, setItemFormData] = useState<any>({})
  const [previewMedia, setPreviewMedia] = useState<{ urls: string[], index: number } | null>(null)

  const calculateIterationStatus = (startDate: string, currentStatus: string) => {
    if (currentStatus === '已完成') return '已完成'
    if (!startDate) return '未开始'
    const today = new Date().toISOString().split('T')[0]
    return startDate <= today ? '进行中' : '未开始'
  }

  const handleAddIteration = async () => {
    if (!newIteration.name || !newIteration.product_id) return alert("请填写必填项")
    const status = calculateIterationStatus(newIteration.start_date, '未开始')
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch("http://localhost:3001/api/iterations", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...newIteration, status })
      })
      if (res.ok) {
        setShowAddIter(false)
        fetchIterations()
        setNewIteration({ name: '', product_id: '', start_date: '', end_date: '', status: '未开始' })
      } else {
        const err = await res.json()
        alert(err.message || "创建失败")
      }
    } catch (e) { alert("网络错误") }
  }

  const fetchIterations = async () => {
    if (typeof window === 'undefined') return
    setLoading(true)
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/iterations?productId=${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok) {
        const list = data.data || []
        setIterations(list)
        if (list.length > 0 && !selectedIter) {
          setSelectedIter(list[0])
          fetchIterDetails(list[0].id, list[0].product_id)
        } else if (selectedIter) {
          // Refresh current selected iter info
          const updated = list.find((it: Iteration) => it.id === selectedIter.id)
          if (updated) setSelectedIter(updated)
        }
      }
    } catch (e) { console.error(e) } finally { setLoading(false) }
  }

  const fetchIterDetails = async (iterId: number, productId: number) => {
    try {
      const token = window.localStorage.getItem("token")
      const headers = { Authorization: `Bearer ${token}` }

      const [resR, resT, resB, resUnR, resUnT, resUnB] = await Promise.all([
        fetch(`http://localhost:3001/api/requirements?iterationId=${iterId}`, { headers }),
        fetch(`http://localhost:3001/api/tasks?iterationId=${iterId}`, { headers }),
        fetch(`http://localhost:3001/api/bugs?iterationId=${iterId}`, { headers }),
        fetch(`http://localhost:3001/api/requirements?productId=${productId}&unassigned=true`, { headers }),
        fetch(`http://localhost:3001/api/tasks?unassigned=true`, { headers }),
        fetch(`http://localhost:3001/api/bugs?productId=${productId}&unassigned=true`, { headers })
      ])

      const [r, t, b, unR, unT, unB] = await Promise.all([
        resR.json(), resT.json(), resB.json(), resUnR.json(), resUnT.json(), resUnB.json()
      ])

      setDetails({ reqs: r.data || [], tasks: t.data || [], bugs: b.data || [] })
      setUnassigned({ reqs: unR.data || [], tasks: unT.data || [], bugs: unB.data || [] })
    } catch (e) { }
  }

  const fetchInitialData = async () => {
    try {
      const token = window.localStorage.getItem("token")
      const headers = { Authorization: `Bearer ${token}` }
      const [resP, resM] = await Promise.all([
        fetch("http://localhost:3001/api/products", { headers }),
        fetch("http://localhost:3001/api/users", { headers })
      ])
      const [p, m] = await Promise.all([resP.json(), resM.json()])
      if (p.success) setProducts(p.data)
      if (m.success) setMembers(m.data)
    } catch (e) { }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchIterations()
      fetchInitialData()
    }, 150)
    return () => clearTimeout(timer)
  }, [])

  const handleLink = async (type: 'requirements' | 'tasks' | 'bugs', id: number) => {
    if (!selectedIter) return
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/${type}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ iteration_id: selectedIter.id })
      })
      if (res.ok) {
        fetchIterDetails(selectedIter.id, selectedIter.product_id)
        fetchIterations()
      } else {
        const err = await res.json()
        alert(err.message || "关联失败")
      }
    } catch (e) { alert("网络错误") }
  }

  const handleUnlink = async (type: 'requirements' | 'tasks' | 'bugs', id: number) => {
    if (!selectedIter) return
    if (!confirm("确定要将此项从当前迭代中移除吗？（它将退回到未分配池）")) return
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/${type}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ iteration_id: null })
      })
      if (res.ok) {
        fetchIterDetails(selectedIter.id, selectedIter.product_id)
        fetchIterations()
      }
    } catch (e) { }
  }

  const handleItemSubmit = async () => {
    if (!showItemModal || !selectedIter) return
    const { type, mode, data } = showItemModal
    const endpointMap = { req: 'requirements', task: 'tasks', bug: 'bugs' }
    const endpoint = endpointMap[type]
    const method = mode === 'create' ? 'POST' : 'PUT'
    const url = mode === 'create' ? `http://localhost:3001/api/${endpoint}` : `http://localhost:3001/api/${endpoint}/${data.id}`

    const payload = {
      ...itemFormData,
      product_id: parseInt(productId),
      iteration_id: selectedIter.id
    }

    // 拦截敏感字段修改，进入申请流程
    if (type === 'task' && mode === 'edit') {
      const changes = []
      if (itemFormData.estimated_hours != data.estimated_hours) {
        changes.push({ field: 'estimated_hours', name: '预估工时', oldVal: data.estimated_hours, newVal: itemFormData.estimated_hours })
      }
      if (itemFormData.planned_completion_date != (data.planned_completion_date || '')) {
        changes.push({ field: 'planned_completion_date', name: '计划完成时间', oldVal: data.planned_completion_date || '无', newVal: itemFormData.planned_completion_date })
      }

      if (changes.length > 0) {
        setShowReasonModal(changes.map(c => ({ taskId: data.id, ...c })))
        return
      }
    }

    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      })
      if (res.ok) {
        setShowItemModal(null)
        fetchIterDetails(selectedIter.id, selectedIter.product_id)
        fetchIterations()
      } else {
        const err = await res.json()
        alert(err.message || "操作失败")
      }
    } catch (e) { alert("网络错误") }
  }

  const handleDeleteItem = async (type: 'req' | 'task' | 'bug', id: number) => {
    if (!confirm("确定要彻底删除该项吗？")) return
    const endpointMap = { req: 'requirements', task: 'tasks', bug: 'bugs' }
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/${endpointMap[type]}/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        if (selectedIter) fetchIterDetails(selectedIter.id, selectedIter.product_id)
        fetchIterations()
      }
    } catch (e) { }
  }

  const handleQuickStatusUpdate = async (type: 'tasks' | 'bugs', id: number, status: string) => {
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/${type}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status })
      })
      if (res.ok) {
        if (selectedIter) fetchIterDetails(selectedIter.id, selectedIter.product_id)
        fetchIterations()
      }
    } catch (e) { }
  }

  const submitChangeRequests = async () => {
    if (!showReasonModal || !changeReason) return alert("请填写变更原因")
    const token = window.localStorage.getItem("token")
    try {
      await Promise.all(showReasonModal.map(req =>
        fetch(`http://localhost:3001/api/tasks/${req.taskId}/change-requests`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            field_name: req.field,
            old_value: String(req.oldVal),
            new_value: String(req.newVal),
            reason: changeReason
          })
        })
      ))
      alert("变更申请已提交，请等待管理员/PM审批")
      setShowReasonModal(null)
      setShowItemModal(null)
      setChangeReason("")
    } catch (e) { alert("提交申请失败") }
  }

  const fetchTaskHistory = async (taskId: number) => {
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/change-requests?productId=${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (data.success) {
        setTaskHistory(data.data.filter((d: any) => d.task_id === taskId))
        setShowHistoryModal(taskId)
      }
    } catch (e) { }
  }

  const getIterationStatusColor = (status: string) => {
    switch (status) {
      case "进行中": return "bg-green-100 text-green-700 border-green-200"
      case "已完成": return "bg-gray-100 text-gray-500 border-gray-200"
      case "未开始": return "bg-blue-100 text-blue-700 border-blue-200"
      default: return "bg-gray-100 text-gray-700 border-gray-200"
    }
  }

  const getBugStatusStyle = (status: string) => {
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

  const getBugStatusIcon = (status: string) => {
    switch (status) {
      case "待处理": return <Clock size={12} className="text-amber-500" />
      case "修复中": return <Play size={12} className="text-blue-500" />
      case "待测试": return <Shield size={12} className="text-indigo-500" />
      case "测试中": return <Target size={12} className="text-purple-500" />
      case "已解决": return <CheckCircle2 size={12} className="text-green-500" />
      case "已关闭": return <XCircle size={12} className="text-gray-400" />
      case "重新打开": return <AlertTriangle size={12} className="text-rose-500" />
      case "已拒绝": return <X size={12} className="text-gray-300" />
      default: return <Clock size={12} />
    }
  }

  const getSeverityStyle = (sev: string) => {
    switch (sev) {
      case "致命": return "text-red-700 bg-red-50 border-red-100"
      case "严重": return "text-orange-700 bg-orange-50 border-orange-100"
      case "一般": return "text-blue-700 bg-blue-50 border-blue-100"
      case "提示": return "text-emerald-700 bg-emerald-50 border-emerald-100"
      default: return "text-gray-600 bg-gray-50 border-gray-100"
    }
  }

  const filteredIterations = iterations.filter(it =>
    it.name.toLowerCase().includes(iterSearch.toLowerCase()) ||
    it.product_name.toLowerCase().includes(iterSearch.toLowerCase())
  )

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">迭代中心</h2>
          <p className="text-gray-500 mt-1">左侧选择迭代，右侧管理详情</p>
        </div>
        {checkPermission('create_iteration') && (
          <button onClick={() => setShowAddIter(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-lg active:scale-95 flex items-center gap-2">
            <Plus size={20} />新迭代周期
          </button>
        )}
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden min-h-0">
        {/* Left: Iteration List */}
        <div className="w-80 bg-white border border-gray-100 rounded-2xl shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b bg-gray-50/50">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                placeholder="搜索迭代或产品..."
                value={iterSearch}
                onChange={e => setIterSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {loading ? (
              Array(5).fill(0).map((_, i) => <div key={i} className="h-20 bg-gray-50 animate-pulse rounded-xl mb-2" />)
            ) : filteredIterations.map(item => (
              <div
                key={item.id}
                onClick={() => { setSelectedIter(item); fetchIterDetails(item.id, item.product_id); }}
                className={`p-4 rounded-xl cursor-pointer transition-all border-2 ${selectedIter?.id === item.id
                  ? 'bg-blue-50 border-blue-200 shadow-sm'
                  : 'border-transparent hover:bg-gray-50 hover:border-gray-100'
                  }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <span className="font-bold text-gray-900 truncate mr-2">{item.name}</span>
                  <span className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${getIterationStatusColor(calculateIterationStatus(item.start_date, item.status))}`}>
                    {calculateIterationStatus(item.start_date, item.status)}
                  </span>
                </div>
                <div className="text-xs text-gray-500 truncate">{item.product_name}</div>
                <div className="mt-3 flex items-center justify-between text-[10px] text-gray-400 font-bold">
                  <span>{Math.round((item.completed_hours / (item.total_hours || 1)) * 100)}% 进度</span>
                  <span>{item.start_date || "?"} ~ {item.end_date || "?"}</span>
                </div>
              </div>
            ))}
            {!loading && filteredIterations.length === 0 && (
              <div className="text-center py-10 text-gray-400 text-sm">未找到相关迭代</div>
            )}
          </div>
        </div>

        {/* Right: Iteration Detail */}
        <div className="flex-1 bg-white border border-gray-100 rounded-2xl shadow-sm flex flex-col overflow-hidden">
          {selectedIter ? (
            <>
              {/* Header & Tabs */}
              <div className="px-8 pt-6 border-b bg-gray-50/30">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-2xl font-black text-gray-900">{selectedIter.name}</h3>
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-full border ${getIterationStatusColor(calculateIterationStatus(selectedIter.start_date, selectedIter.status))}`}>
                        {calculateIterationStatus(selectedIter.start_date, selectedIter.status)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1">{selectedIter.product_name} · 迭代管理</p>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-500 font-medium">
                    <div className="flex items-center gap-1.5"><Calendar size={16} /> {selectedIter.start_date} ~ {selectedIter.end_date}</div>
                    <div className="h-4 w-px bg-gray-200 mx-2" />
                    {checkPermission('edit_iteration') && (
                      <button
                        onClick={() => setEditingIter(selectedIter)}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"
                        title="修改迭代信息"
                      >
                        <Edit2 size={18} />
                      </button>
                    )}
                    {checkPermission('edit_iteration') && calculateIterationStatus(selectedIter.start_date, selectedIter.status) !== '已完成' && (
                      <button
                        onClick={async () => {
                          if (confirm("确定要关闭（完成）当前迭代吗？")) {
                            const token = window.localStorage.getItem("token")
                            const res = await fetch(`http://localhost:3001/api/iterations/${selectedIter.id}`, {
                              method: "PUT",
                              headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                              body: JSON.stringify({ status: '已完成' })
                            })
                            if (res.ok) fetchIterations()
                          }
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 hover:bg-green-600 hover:text-white rounded-xl font-bold transition-all border border-green-100 shadow-sm"
                      >
                        <CheckCircle2 size={16} />
                        完成迭代
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-8">
                  {[
                    { id: 'overview', name: '概览', icon: LayoutDashboard },
                    { id: 'requirements', name: '需求', icon: Target },
                    { id: 'tasks', name: '任务', icon: CheckCircle2 },
                    { id: 'bugs', name: '缺陷', icon: Bug },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`pb-4 px-1 flex items-center gap-2 text-sm font-bold transition-all relative ${activeTab === tab.id
                        ? 'text-blue-600'
                        : 'text-gray-400 hover:text-gray-600'
                        }`}
                    >
                      <tab.icon size={18} />
                      {tab.name}
                      {activeTab === tab.id && (
                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t-full" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto p-8">
                {activeTab === 'overview' && (
                  <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="grid grid-cols-3 gap-6">
                      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition-all hover:shadow-md">
                        <div className="text-xs font-bold text-gray-400 uppercase mb-3">已排入需求</div>
                        <div className="flex items-center gap-3 text-indigo-600">
                          <Target size={24} />
                          <span className="text-3xl font-black text-gray-900">{details.reqs.length}</span>
                        </div>
                      </div>
                      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition-all hover:shadow-md">
                        <div className="text-xs font-bold text-gray-400 uppercase mb-3">开发任务</div>
                        <div className="flex items-center gap-3 text-blue-600">
                          <CheckCircle2 size={24} />
                          <span className="text-3xl font-black text-gray-900">{details.tasks.length}</span>
                        </div>
                      </div>
                      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm transition-all hover:shadow-md">
                        <div className="text-xs font-bold text-gray-400 uppercase mb-3">修复缺陷</div>
                        <div className="flex items-center gap-3 text-red-600">
                          <Bug size={24} />
                          <span className="text-3xl font-black text-gray-900">{details.bugs.length}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-50/50 p-8 rounded-3xl border border-dashed border-gray-200">
                      <h4 className="text-sm font-bold text-gray-900 mb-6 uppercase tracking-wider">迭代进度</h4>
                      <div className="space-y-4">
                        <div className="flex justify-between text-sm font-bold">
                          <span className="text-gray-500">工时消耗情况</span>
                          <span className="text-blue-600">{selectedIter.completed_hours} / {selectedIter.total_hours}h</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div
                            className="bg-blue-600 h-3 rounded-full transition-all duration-1000 shadow-lg shadow-blue-100"
                            style={{ width: `${Math.round((selectedIter.completed_hours / (selectedIter.total_hours || 1)) * 100)}%` }}
                          />
                        </div>
                        <p className="text-xs text-gray-400 font-medium">进度根据任务预计工时与已完成状态自动计算</p>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'requirements' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="flex items-center justify-between">
                      <h4 className="text-lg font-bold text-gray-900 flex items-center gap-2">关联需求 ({details.reqs.length})</h4>
                      <div className="flex gap-2">
                        {checkPermission('edit_requirement') && (
                          <button onClick={() => setShowLinkModal('req')} className="text-xs font-bold text-blue-600 bg-blue-50 px-4 py-2 rounded-xl hover:bg-blue-100 transition-all flex items-center gap-2">
                            <LinkIcon size={14} /> 关联
                          </button>
                        )}
                        {checkPermission('create_requirement') && (
                          <button onClick={() => { setShowItemModal({ type: 'req', mode: 'create' }); setItemFormData({ title: '', status: '规划中', priority: '中' }) }} className="text-xs font-bold text-white bg-blue-600 px-4 py-2 rounded-xl hover:bg-blue-700 transition-all flex items-center gap-2">
                            <Plus size={14} /> 新建需求
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-4">
                      {details.reqs.map(r => {
                        const subtasks = details.tasks.filter(t => t.requirement_id === r.id);
                        return (
                          <div key={r.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden group">
                            <div className="p-4 bg-gray-50/50 flex items-center justify-between border-b border-gray-100">
                              <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                                  <Target size={18} />
                                </div>
                                <div>
                                  <div className="font-bold text-gray-900 leading-none">{r.title}</div>
                                  <div className="text-[10px] text-gray-400 font-bold mt-1 uppercase tracking-tight">Requirement ID: {r.id}</div>
                                </div>
                                <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded-md border border-indigo-100 uppercase">{r.status}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => {
                                    setShowItemModal({ type: 'task', mode: 'create' });
                                    setItemFormData({ title: '', status: '待处理', assignee_id: '', estimated_hours: 1, requirement_id: r.id });
                                  }}
                                  className="text-[10px] font-black text-indigo-600 bg-white border border-indigo-100 px-3 py-1.5 rounded-lg hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                                >
                                  拆解任务
                                </button>
                                {checkPermission('edit_requirement') && (
                                  <button onClick={() => { setShowItemModal({ type: 'req', mode: 'edit', data: r }); setItemFormData(r) }} className="p-1.5 text-gray-400 hover:text-blue-500 rounded-lg">
                                    <Edit2 size={14} />
                                  </button>
                                )}
                                {checkPermission('edit_requirement') && (
                                  <button onClick={() => handleUnlink('requirements', r.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg">
                                    <Unlink size={14} />
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="bg-white">
                              {subtasks.length > 0 ? (
                                <div className="divide-y divide-gray-50">
                                  {subtasks.map(t => (
                                    <div key={t.id} className="px-6 py-4 flex items-center justify-between hover:bg-blue-50/20 transition-colors relative">
                                      {/* Tree Connector */}
                                      <div className="absolute left-[26px] top-0 bottom-0 w-[2px] bg-indigo-50"></div>

                                      <div className="flex items-center gap-4 pl-8 relative">
                                        {/* Horizontal Connector */}
                                        <div className="absolute -left-0 top-1/2 -translate-y-1/2 w-4 h-[2px] bg-indigo-50"></div>

                                        <div className={`h-2 w-2 rounded-full shrink-0 ${t.status === '已完成' ? 'bg-green-500' : 'bg-blue-500'}`} />
                                        <div className="flex flex-col">
                                          <span className={`text-sm font-bold ${t.status === '已完成' ? 'text-gray-400 line-through font-medium' : 'text-gray-700'}`}>{t.title}</span>
                                          <span className="text-[10px] text-gray-400 font-medium">#{t.id}</span>
                                        </div>
                                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase ${t.status === '已完成' ? 'bg-green-50 text-green-600' : (t.is_delayed === 1 ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-blue-50 text-blue-600')}`}>
                                          {t.is_delayed === 1 && t.status !== '已完成' ? '已延期' : t.status}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-6 text-[10px] font-bold text-gray-400">
                                        <div className="flex items-center gap-1.5 min-w-[70px]"><User size={12} className="text-gray-300" /> {t.assignee_name || "未指派"}</div>
                                        <div className="flex items-center gap-1.5 min-w-[40px]"><Clock size={12} className="text-gray-300" /> {t.estimated_hours}h</div>
                                        {t.planned_completion_date && <div className="flex items-center gap-1.5 min-w-[100px] text-indigo-500"><Calendar size={12} /> {t.planned_completion_date}</div>}
                                        <div className="flex items-center gap-1">
                                          {t.status !== '已完成' && (
                                            <button
                                              onClick={() => handleQuickStatusUpdate('tasks', t.id, '已完成')}
                                              className="p-1.5 hover:text-green-600 text-gray-300 transition-colors"
                                              title="快速完成"
                                            >
                                              <CheckCircle2 size={14} />
                                            </button>
                                          )}
                                          <button onClick={() => fetchTaskHistory(t.id)} title="变更追溯" className="p-1.5 hover:text-indigo-600 text-gray-300 transition-colors">
                                            <Clock size={14} />
                                          </button>
                                          <button onClick={() => { setShowItemModal({ type: 'task', mode: 'edit', data: t }); setItemFormData(t) }} className="p-1.5 hover:text-blue-500 text-gray-300 transition-colors">
                                            <Edit2 size={14} />
                                          </button>
                                          <button onClick={() => handleDeleteItem('task', t.id)} className="p-1.5 hover:text-red-500 text-gray-300 transition-colors">
                                            <Trash2 size={14} />
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="px-14 py-4 text-[11px] text-gray-400 italic flex items-center gap-2">
                                  <div className="w-1.5 h-1.5 rounded-full bg-gray-200"></div>
                                  尚未拆解子任务
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Unassigned Tasks Section */}
                      {details.tasks.filter(t => !t.requirement_id).length > 0 && (
                        <div className="mt-4">
                          <div className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-4 mb-2 flex items-center gap-2">
                            <div className="flex-1 h-[1px] bg-gray-100"></div>
                            未关联需求的任务
                            <div className="flex-1 h-[1px] bg-gray-100"></div>
                          </div>
                          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden divide-y divide-gray-50">
                            {details.tasks.filter(t => !t.requirement_id).map(t => (
                              <div key={t.id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                                <div className="flex items-center gap-4">
                                  <div className={`h-2 w-2 rounded-full shrink-0 ${t.status === '已完成' ? 'bg-green-500' : (t.is_delayed === 1 ? 'bg-rose-500' : 'bg-blue-500')}`} />
                                  <span className={`text-sm font-bold ${t.status === '已完成' ? 'text-gray-400 line-through font-medium' : 'text-gray-700'}`}>{t.title}</span>
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase ${t.status === '已完成' ? 'bg-green-50 text-green-600' : (t.is_delayed === 1 ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-blue-50 text-blue-600')}`}>
                                    {t.is_delayed === 1 && t.status !== '已完成' ? '已延期' : t.status}
                                  </span>
                                </div>
                                <div className="flex items-center gap-6 text-[10px] font-bold text-gray-400">
                                  <div className="flex items-center gap-1.5 min-w-[70px]"><User size={12} className="text-gray-300" /> {t.assignee_name || "未指派"}</div>
                                  <div className="flex items-center gap-1.5 min-w-[40px]"><Clock size={12} className="text-gray-300" /> {t.estimated_hours}h</div>
                                  {t.planned_completion_date && <div className="flex items-center gap-1.5 min-w-[100px] text-indigo-500"><Calendar size={12} /> {t.planned_completion_date}</div>}
                                  <div className="flex items-center gap-1">
                                    {t.status !== '已完成' && (
                                      <button
                                        onClick={() => handleQuickStatusUpdate('tasks', t.id, '已完成')}
                                        className="p-1.5 hover:text-green-600 text-gray-300 transition-colors"
                                        title="快速完成"
                                      >
                                        <CheckCircle2 size={14} />
                                      </button>
                                    )}
                                    <button onClick={() => fetchTaskHistory(t.id)} title="查看变更历史与追溯" className="p-1.5 hover:text-indigo-600 text-gray-300 transition-colors">
                                      <Clock size={14} />
                                    </button>
                                    <button onClick={() => { setShowItemModal({ type: 'task', mode: 'edit', data: t }); setItemFormData(t) }} className="p-1.5 hover:text-blue-500 text-gray-300 transition-colors">
                                      <Edit2 size={14} />
                                    </button>
                                    <button onClick={() => handleDeleteItem('task', t.id)} className="p-1.5 hover:text-red-500 text-gray-300 transition-colors">
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {details.reqs.length === 0 && details.tasks.length === 0 && (
                        <div className="text-center py-20 bg-gray-50/50 rounded-3xl border border-dashed text-gray-400 font-medium">暂时没有排入任何需求或任务</div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'tasks' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="flex items-center justify-between">
                      <h4 className="text-lg font-bold text-gray-900 flex items-center gap-2">迭代任务 ({details.tasks.length})</h4>
                      <div className="flex gap-2">
                        <button onClick={() => setShowLinkModal('task')} className="text-xs font-bold text-blue-600 bg-blue-50 px-4 py-2 rounded-xl hover:bg-blue-100 transition-all flex items-center gap-2">
                          <LinkIcon size={14} /> 关联
                        </button>
                        <button onClick={() => { setShowItemModal({ type: 'task', mode: 'create' }); setItemFormData({ title: '', status: '待处理', assignee_id: '', estimated_hours: 1 }) }} className="text-xs font-bold text-white bg-blue-600 px-4 py-2 rounded-xl hover:bg-blue-700 transition-all flex items-center gap-2">
                          <Plus size={14} /> 新建任务
                        </button>
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
                      <div className="divide-y divide-gray-50">
                        {details.tasks.map(t => (
                          <div key={t.id} className="p-5 flex items-center justify-between hover:bg-gray-50 transition-colors group">
                            <div className="flex items-center gap-4">
                              <div className={`h-2.5 w-2.5 rounded-full ${t.status === '已完成' ? 'bg-green-500' : 'bg-blue-500'}`} />
                              <span className={`font-bold ${t.status === '已完成' ? 'line-through text-gray-400' : 'text-gray-700'}`}>{t.title}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="text-xs text-gray-400 font-bold flex items-center gap-4">
                                <span className="flex items-center gap-1.5"><User size={14} /> {t.assignee_name || "未指派"}</span>
                                <span className="flex items-center gap-1.5"><Clock size={14} /> {t.estimated_hours}h</span>
                                {t.planned_completion_date && (
                                  <div className="flex flex-col gap-1 items-end">
                                    <span className="flex items-center gap-1.5 text-indigo-500"><Calendar size={14} /> 计划于 {t.planned_completion_date}</span>
                                    {t.is_delayed === 1 && t.status !== '已完成' && <span className="text-[10px] font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-100 flex items-center gap-1 animate-pulse"><AlertCircle size={10} /> 已延期风险</span>}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center opacity-0 group-hover:opacity-100 transition-all ml-4">
                                {t.status !== '已完成' && (
                                  <button
                                    onClick={() => handleQuickStatusUpdate('tasks', t.id, '已完成')}
                                    className="p-2 text-gray-300 hover:text-green-600 hover:bg-green-50 rounded-lg"
                                    title="快速完成"
                                  >
                                    <CheckCircle2 size={16} />
                                  </button>
                                )}
                                <button onClick={() => fetchTaskHistory(t.id)} title="查看变更历史与追溯" className="p-2 text-gray-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg">
                                  <Clock size={16} />
                                </button>
                                <button onClick={() => { setShowItemModal({ type: 'task', mode: 'edit', data: t }); setItemFormData(t) }} className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg">
                                  <Edit2 size={16} />
                                </button>
                                <button onClick={() => handleUnlink('tasks', t.id)} title="从迭代中移除" className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg">
                                  <Unlink size={16} />
                                </button>
                                <button onClick={() => handleDeleteItem('task', t.id)} title="彻底删除" className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg">
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                        {details.tasks.length === 0 && <div className="text-center py-20 text-gray-400 font-medium">暂无迭代任务</div>}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'bugs' && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="flex items-center justify-between">
                      <h4 className="text-lg font-bold text-gray-900 flex items-center gap-2">修复缺陷 ({details.bugs.length})</h4>
                      <div className="flex gap-2">
                        <button onClick={() => setShowLinkModal('bug')} className="text-xs font-bold text-red-600 bg-red-50 px-4 py-2 rounded-xl hover:bg-red-100 transition-all flex items-center gap-2">
                          <LinkIcon size={14} /> 关联
                        </button>
                        <button onClick={() => { setShowItemModal({ type: 'bug', mode: 'create' }); setItemFormData({ title: '', severity: '一般', status: '待处理', assignee_id: '' }) }} className="text-xs font-bold text-white bg-red-600 px-4 py-2 rounded-xl hover:bg-red-700 transition-all flex items-center gap-2">
                          <Plus size={14} /> 新建缺陷
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col gap-4">
                      {details.bugs.map(b => (
                        <div key={b.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden group hover:shadow-md transition-all">
                          <div className="p-5 flex flex-col gap-4">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl bg-red-50 text-red-500 flex items-center justify-center shrink-0">
                                  <Bug size={22} />
                                </div>
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-gray-900 leading-tight line-clamp-1">{b.title}</span>
                                    <span className={`shrink-0 text-[10px] font-black px-2 py-0.5 rounded-md border uppercase ${getSeverityStyle(b.severity)}`}>
                                      {b.severity}
                                    </span>
                                    {b.is_delayed === 1 && (
                                      <span className="text-[10px] font-black text-rose-600 bg-rose-50 px-2 py-0.5 rounded-lg border border-rose-100 flex items-center gap-1 animate-pulse">
                                        <AlertCircle size={10} /> 已延期
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-4 text-xs font-bold text-gray-400">
                                    <span className="flex items-center gap-1.5"><User size={14} /> {b.assignee_name || "未指派"}</span>
                                    <span className="flex items-center gap-1.5"><Clock size={14} /> {b.estimated_hours || 0}h</span>
                                    {b.planned_completion_date && (
                                      <span className={`flex items-center gap-1.5 ${b.is_delayed ? 'text-rose-500' : 'text-indigo-500'}`}>
                                        <Calendar size={14} /> 计划于 {b.planned_completion_date}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold ${getBugStatusStyle(b.status)}`}>
                                {getBugStatusIcon(b.status)}
                                {b.status}
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                              <div className="flex items-center gap-1">
                                {(b as any).attachments && JSON.parse((b as any).attachments).length > 0 ? (
                                  <div className="flex -space-x-2 overflow-hidden">
                                    {JSON.parse((b as any).attachments || "[]").slice(0, 3).map((url: string, idx: number) => (
                                      <div key={idx} className="h-7 w-7 rounded-lg border-2 border-white bg-gray-50 overflow-hidden shadow-sm cursor-pointer" onClick={() => setPreviewMedia({ urls: JSON.parse((b as any).attachments!), index: idx })}>
                                        {url.match(/\.(mp4|webm|ogg|mov)$|video/i) ? (
                                          <div className="w-full h-full flex items-center justify-center text-blue-500 bg-blue-50 scale-75"><Play size={12} /></div>
                                        ) : (
                                          <img src={url} className="w-full h-full object-cover" />
                                        )}
                                      </div>
                                    ))}
                                    {JSON.parse((b as any).attachments).length > 3 && (
                                      <div className="h-7 w-7 rounded-lg border-2 border-white bg-gray-100 flex items-center justify-center text-[10px] font-black text-gray-400">+{JSON.parse((b as any).attachments).length - 3}</div>
                                    )}
                                  </div>
                                ) : (
                                  <button onClick={() => { setShowItemModal({ type: 'bug', mode: 'edit', data: b }); setItemFormData(b) }} className="text-[10px] text-gray-400 flex items-center gap-1 hover:text-red-500 transition-colors font-bold uppercase">
                                    <Paperclip size={12} /> 补充证据
                                  </button>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                {/* Workflow Actions */}
                                {b.status === '待处理' && (
                                  <button onClick={() => handleQuickStatusUpdate('bugs', b.id, '修复中')} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-600 hover:text-white transition-all flex items-center gap-1">
                                    <Play size={12} /> 开始修复
                                  </button>
                                )}
                                {b.status === '修复中' && (
                                  <button onClick={() => handleQuickStatusUpdate('bugs', b.id, '待测试')} className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-600 hover:text-white transition-all flex items-center gap-1">
                                    <Shield size={12} /> 提交测试
                                  </button>
                                )}
                                {b.status === '待测试' && (
                                  <button onClick={() => handleQuickStatusUpdate('bugs', b.id, '测试中')} className="px-3 py-1.5 bg-purple-50 text-purple-600 rounded-lg text-xs font-bold hover:bg-purple-600 hover:text-white transition-all flex items-center gap-1">
                                    <Target size={12} /> 开始测试
                                  </button>
                                )}
                                {(b.status === '测试中' || b.status === '已解决' || b.status === '待测试') && (
                                  <button onClick={() => handleQuickStatusUpdate('bugs', b.id, '已关闭')} className="px-3 py-1.5 bg-green-50 text-green-600 rounded-lg text-xs font-bold hover:bg-green-600 hover:text-white transition-all flex items-center gap-1">
                                    <CheckCircle2 size={12} /> 确认修复
                                  </button>
                                )}
                                {(b.status === '测试中' || b.status === '待测试') && (
                                  <button onClick={() => handleQuickStatusUpdate('bugs', b.id, '重新打开')} className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-600 hover:text-white transition-all flex items-center gap-1">
                                    <AlertTriangle size={12} /> 仍有缺陷
                                  </button>
                                )}
                                {b.status === '已关闭' && (
                                  <button onClick={() => handleQuickStatusUpdate('bugs', b.id, '重新打开')} className="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-lg text-xs font-bold hover:bg-rose-600 hover:text-white transition-all flex items-center gap-1">
                                    <Play size={12} /> 重新激活
                                  </button>
                                )}

                                <div className="h-4 w-px bg-gray-100 mx-1" />

                                <button onClick={() => { setShowItemModal({ type: 'bug', mode: 'edit', data: b }); setItemFormData(b) }} className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all"><Edit2 size={16} /></button>
                                <button onClick={() => handleUnlink('bugs', b.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"><Unlink size={16} /></button>
                                <button onClick={() => handleDeleteItem('bug', b.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"><Trash2 size={16} /></button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    {details.bugs.length === 0 && <div className="text-center py-20 bg-red-50/10 rounded-2xl border border-dashed border-red-100 text-gray-400 font-medium">暂无关联缺陷</div>}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                <GitBranch size={40} className="text-gray-200" />
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-1">未选择迭代</h4>
              <p className="text-sm">请在左侧列表中选择一个迭代以查看详细进度和管理研发资产</p>
            </div>
          )}
        </div>
      </div>

      {/* 关联池模态框 - Same as before but styled better */}
      {
        showLinkModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in duration-300">
              <div className={`px-8 py-6 border-b flex items-center justify-between ${showLinkModal === 'bug' ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700'
                }`}>
                <h3 className="text-xl font-black flex items-center gap-3">
                  <LinkIcon size={24} />
                  关联已有{showLinkModal === 'req' ? '需求' : showLinkModal === 'task' ? '任务' : '缺陷'}
                </h3>
                <button
                  onClick={() => setShowLinkModal(null)}
                  className="p-2 hover:bg-black/5 rounded-full transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 space-y-3">
                {(showLinkModal === 'req' ? unassigned.reqs : showLinkModal === 'task' ? unassigned.tasks : unassigned.bugs).map(item => (
                  <div key={item.id} className="p-4 border border-gray-100 rounded-2xl hover:border-blue-200 hover:bg-blue-50/30 transition-all flex items-center justify-between group">
                    <span className="font-bold text-gray-700">{item.title}</span>
                    <button
                      onClick={() => handleLink(showLinkModal === 'req' ? 'requirements' : showLinkModal === 'task' ? 'tasks' : 'bugs', item.id)}
                      className="text-xs font-bold text-blue-600 bg-white px-4 py-2 rounded-xl border border-blue-100 shadow-sm hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all"
                    >
                      排入此迭代
                    </button>
                  </div>
                ))}
                {((showLinkModal === 'req' ? unassigned.reqs : showLinkModal === 'task' ? unassigned.tasks : unassigned.bugs).length === 0) && (
                  <div className="text-center py-16 text-gray-400 font-medium">暂无可选的未分配项</div>
                )}
              </div>
            </div>
          </div>
        )
      }

      {/* 新增迭代模态框 - Same as before but styled better */}
      {
        showAddIter && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
              <div className="px-8 py-6 border-b flex items-center justify-between bg-gray-50/50">
                <h3 className="text-xl font-black text-gray-900">规划新迭代</h3>
                <button
                  onClick={() => setShowAddIter(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
              <div className="p-8 space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">所属产品</label>
                  <div className="w-full p-3.5 bg-gray-100 border border-gray-200 rounded-xl text-sm font-bold text-gray-500">
                    {products.find(p => p.id === parseInt(productId))?.name || "当前产品"}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">迭代名称 *</label>
                  <input
                    className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium"
                    placeholder="例如：Sprint 1"
                    value={newIteration.name}
                    onChange={e => setNewIteration({ ...newIteration, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">开始日期</label>
                    <input
                      type="date"
                      className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium"
                      value={newIteration.start_date}
                      onChange={e => setNewIteration({ ...newIteration, start_date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">结束日期</label>
                    <input
                      type="date"
                      className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium"
                      value={newIteration.end_date}
                      onChange={e => setNewIteration({ ...newIteration, end_date: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="px-8 py-6 bg-gray-50/50 flex justify-end gap-3 border-t">
                <button
                  className="px-6 py-2.5 text-sm text-gray-500 font-bold hover:text-gray-900 transition-colors"
                  onClick={() => setShowAddIter(false)}
                >
                  取消
                </button>
                <button
                  className="px-8 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl active:scale-95 hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
                  onClick={handleAddIteration}
                >
                  立即创建
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* 编辑迭代模态框 */}
      {
        editingIter && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
              <div className="px-8 py-6 border-b flex items-center justify-between bg-blue-50/50 text-blue-800">
                <h3 className="text-xl font-black">修改迭代信息</h3>
                <button
                  onClick={() => setEditingIter(null)}
                  className="p-2 hover:bg-white rounded-full transition-colors shadow-sm"
                >
                  <X size={24} className="text-blue-400" />
                </button>
              </div>
              <div className="p-8 space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">迭代名称 *</label>
                  <input
                    className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium"
                    value={editingIter.name}
                    onChange={e => setEditingIter({ ...editingIter, name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">开始日期</label>
                    <input
                      type="date"
                      className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium"
                      value={editingIter.start_date}
                      onChange={e => {
                        const newDate = e.target.value;
                        const newStatus = calculateIterationStatus(newDate, editingIter.status);
                        setEditingIter({ ...editingIter, start_date: newDate, status: newStatus });
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-gray-700">结束日期</label>
                    <input
                      type="date"
                      className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium"
                      value={editingIter.end_date}
                      onChange={e => setEditingIter({ ...editingIter, end_date: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">状态</label>
                  <select
                    className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium appearance-none"
                    value={editingIter.status === '已完成' ? '已完成' : '自动'}
                    onChange={e => {
                      if (e.target.value === '已完成') {
                        setEditingIter({ ...editingIter, status: '已完成' })
                      } else {
                        const autoStatus = calculateIterationStatus(editingIter.start_date, '自动更新')
                        setEditingIter({ ...editingIter, status: autoStatus })
                      }
                    }}
                  >
                    <option value="自动">
                      自动 (基于开始日期: {calculateIterationStatus(editingIter.start_date, '自动更新')})
                    </option>
                    <option value="已完成">已完成 (手动设置)</option>
                  </select>
                  <p className="text-[10px] text-gray-400 font-medium mt-1">
                    * “未开始”与“进行中”状态由日期驱动自动切换
                  </p>
                </div>
              </div>
              <div className="px-8 py-6 bg-gray-50/50 flex justify-end gap-3 border-t">
                <button
                  className="px-6 py-2.5 text-sm text-gray-500 font-bold"
                  onClick={() => setEditingIter(null)}
                >
                  取消
                </button>
                <button
                  className="px-8 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl active:scale-95 hover:bg-blue-700 transition-all shadow-lg"
                  onClick={async () => {
                    const token = window.localStorage.getItem("token")
                    const res = await fetch(`http://localhost:3001/api/iterations/${editingIter.id}`, {
                      method: "PUT",
                      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                      body: JSON.stringify(editingIter)
                    })
                    if (res.ok) {
                      setEditingIter(null)
                      fetchIterations()
                    }
                  }}
                >
                  保存修改
                </button>
              </div>
            </div>
          </div>
        )
      }
      {/* 项增改模态框 */}
      {
        showItemModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[65] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
              <div className={`px-8 py-6 border-b flex items-center justify-between ${showItemModal.type === 'task' && showItemModal.mode === 'create' ? 'bg-indigo-50/50' : 'bg-gray-50/50'}`}>
                <div className="flex flex-col">
                  <h3 className="text-xl font-black text-gray-900 leading-none">
                    {showItemModal.mode === 'create' ? '新建' : '编辑'}
                    {showItemModal.type === 'req' ? '需求' : showItemModal.type === 'task' ? '任务' : '缺陷'}
                  </h3>
                  {showItemModal.type === 'task' && itemFormData.requirement_id && (
                    <p className="text-[10px] font-bold text-indigo-500 mt-2 uppercase tracking-widest leading-none">
                      关联至: {details.reqs.find(r => r.id === itemFormData.requirement_id)?.title || '未知需求'}
                    </p>
                  )}
                </div>
                <button onClick={() => setShowItemModal(null)} className="p-2 hover:bg-white rounded-full transition-colors shadow-sm"><X size={24} className="text-gray-400" /></button>
              </div>
              <div className="p-8 space-y-5">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">标题 *</label>
                  <input
                    className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm font-medium"
                    placeholder="请输入标题"
                    value={itemFormData.title || ""}
                    onChange={e => setItemFormData({ ...itemFormData, title: e.target.value })}
                  />
                </div>

                {showItemModal.type === 'req' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-700">状态</label>
                      <select className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm" value={itemFormData.status} onChange={e => setItemFormData({ ...itemFormData, status: e.target.value })}>
                        <option value="规划中">规划中</option>
                        <option value="开发中">开发中</option>
                        <option value="测试中">测试中</option>
                        <option value="已上线">已上线</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-700">优先级</label>
                      <select className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm" value={itemFormData.priority} onChange={e => setItemFormData({ ...itemFormData, priority: e.target.value })}>
                        <option value="高">高</option>
                        <option value="中">中</option>
                        <option value="低">低</option>
                      </select>
                    </div>
                  </div>
                )}

                {showItemModal.type === 'task' && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700">指派给</label>
                        <select className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm" value={itemFormData.assignee_id} onChange={e => setItemFormData({ ...itemFormData, assignee_id: e.target.value })}>
                          <option value="">未指派</option>
                          {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700">预估工时</label>
                        <input type="number" className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm" value={itemFormData.estimated_hours} onChange={e => setItemFormData({ ...itemFormData, estimated_hours: e.target.value })} />
                        <p className="text-[10px] text-gray-400 font-medium italic">* 修改此项需要进入审核流程</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700">计划完成时间</label>
                        <input type="date" className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm" value={itemFormData.planned_completion_date || ''} onChange={e => setItemFormData({ ...itemFormData, planned_completion_date: e.target.value })} />
                        <p className="text-[10px] text-gray-400 font-medium italic">* 修改此项需要进入审核流程</p>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700">状态</label>
                        <select className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm" value={itemFormData.status} onChange={e => setItemFormData({ ...itemFormData, status: e.target.value })}>
                          <option value="待处理">待处理</option>
                          <option value="进行中">进行中</option>
                          <option value="已完成">已完成</option>
                          <option value="已拒绝">已拒绝</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}

                {showItemModal.type === 'bug' && (
                  <>
                    {/* Attachment Section - Moved to top for visibility */}
                    <div className="space-y-4 bg-red-50/50 p-5 rounded-2xl border border-red-100/50">
                      <label className="text-sm font-black text-red-800 flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <Paperclip size={18} /> 关键证据预览/上传 (图片/视频)
                        </span>
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {itemFormData.attachments && JSON.parse(itemFormData.attachments).map((url: string, idx: number) => (
                          <div key={url} className="relative aspect-square rounded-lg border border-gray-100 overflow-hidden group bg-white shadow-sm">
                            {url.match(/\.(mp4|webm|ogg|mov)$|video/i) ? (
                              <div className="w-full h-full flex items-center justify-center text-blue-500 bg-blue-50">
                                <Play size={20} />
                              </div>
                            ) : (
                              <img src={url} className="w-full h-full object-cover" />
                            )}
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity gap-2" onClick={() => setPreviewMedia({ urls: JSON.parse(itemFormData.attachments), index: idx })}>
                              <Search size={14} className="text-white" />
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const current = JSON.parse(itemFormData.attachments);
                                  setItemFormData({ ...itemFormData, attachments: JSON.stringify(current.filter((u: string) => u !== url)) });
                                }}
                                className="p-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 shadow-sm"
                              >
                                <X size={10} />
                              </button>
                            </div>
                          </div>
                        ))}
                        <label className="aspect-square rounded-lg border-2 border-dashed border-gray-200 bg-white flex flex-col items-center justify-center text-gray-400 hover:border-red-400 hover:text-red-500 transition-all cursor-pointer">
                          <Upload size={20} />
                          <span className="text-[10px] mt-1 font-bold">追加证据</span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const formData = new FormData();
                              formData.append('file', file);
                              const token = window.localStorage.getItem("token");
                              try {
                                const res = await fetch("http://localhost:3001/api/upload", {
                                  method: "POST",
                                  headers: { Authorization: `Bearer ${token}` },
                                  body: formData
                                });
                                const data = await res.json();
                                if (data.success) {
                                  const current = itemFormData.attachments ? JSON.parse(itemFormData.attachments) : [];
                                  setItemFormData({ ...itemFormData, attachments: JSON.stringify([...current, data.url]) });
                                }
                              } catch (e) { alert("上传失败"); }
                            }}
                            accept="image/*,video/*"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700">严重程度</label>
                        <select className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium" value={itemFormData.severity} onChange={e => setItemFormData({ ...itemFormData, severity: e.target.value })}>
                          <option value="致命">致命</option>
                          <option value="严重">严重</option>
                          <option value="一般">一般</option>
                          <option value="提示">提示</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-bold text-gray-700">状态</label>
                        <select className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium" value={itemFormData.status} onChange={e => setItemFormData({ ...itemFormData, status: e.target.value })}>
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
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-700">优先级</label>
                      <select className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium" value={itemFormData.priority || "中"} onChange={e => setItemFormData({ ...itemFormData, priority: e.target.value })}>
                        <option value="高">高</option>
                        <option value="中">中</option>
                        <option value="低">低</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-700">重现步骤</label>
                      <textarea className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl h-24 resize-none text-sm" placeholder="1. 打开页面... 2. 点击按钮..." value={itemFormData.steps || ""} onChange={e => setItemFormData({ ...itemFormData, steps: e.target.value })} />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold text-gray-700">负责人</label>
                      <select className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-600 appearance-none bg-white" value={itemFormData.assignee_id || ""} onChange={e => setItemFormData({ ...itemFormData, assignee_id: e.target.value })}>
                        <option value="">未指派</option>
                        {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-sm font-bold text-gray-700">预估工时 (h)</label>
                        <input
                          type="number"
                          step="0.5"
                          className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-600"
                          value={itemFormData.estimated_hours || ""}
                          onChange={e => setItemFormData({ ...itemFormData, estimated_hours: e.target.value })}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-bold text-gray-700">计划完成日期</label>
                        <input
                          type="date"
                          className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-600"
                          value={itemFormData.planned_completion_date || ""}
                          onChange={e => setItemFormData({ ...itemFormData, planned_completion_date: e.target.value })}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="px-8 py-6 bg-gray-50/50 flex justify-end gap-3 border-t">
                <button className="px-6 py-2.5 text-sm text-gray-500 font-bold" onClick={() => setShowItemModal(null)}>取消</button>
                <button className="px-8 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl shadow-lg" onClick={handleItemSubmit}>
                  {showItemModal.mode === 'create' ? '立即创建' : '保存修改'}
                </button>
              </div>
            </div>
          </div>
        )
      }

      {/* 变更原因模态框 */}
      {
        showReasonModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[70] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
              <div className="px-8 py-6 border-b bg-amber-50 text-amber-800 flex items-center justify-between">
                <h3 className="text-xl font-black">变更申请确认</h3>
                <button onClick={() => setShowReasonModal(null)}><X size={24} /></button>
              </div>
              <div className="p-8 space-y-6">
                <div className="space-y-3">
                  <p className="text-sm font-bold text-gray-600">您修改了以下敏感字段，需提交申请：</p>
                  <div className="bg-gray-50 rounded-2xl p-4 space-y-2">
                    {showReasonModal.map((reg: any, i) => (
                      <div key={i} className="text-xs flex justify-between">
                        <span className="text-gray-400 font-bold">{reg.name}:</span>
                        <span className="font-black text-gray-700">{reg.oldVal} → {reg.newVal}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-700">变更原因 *</label>
                  <textarea
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500 min-h-[100px] text-sm font-medium"
                    placeholder="如果是延期，请详细说明原因以供追溯..."
                    value={changeReason}
                    onChange={e => setChangeReason(e.target.value)}
                  />
                </div>
              </div>
              <div className="px-8 py-6 bg-gray-50 flex justify-end gap-3 border-t">
                <button className="px-6 py-2 text-sm font-bold text-gray-400" onClick={() => setShowReasonModal(null)}>取消</button>
                <button className="px-8 py-2.5 bg-amber-600 text-white rounded-xl font-bold shadow-lg shadow-amber-100 active:scale-95" onClick={submitChangeRequests}>提交申请</button>
              </div>
            </div>
          </div>
        )
      }

      {/* 变更历史 (追溯) 模态框 */}
      {
        showHistoryModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[70] p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in duration-300 flex flex-col max-h-[80vh]">
              <div className="px-8 py-6 border-b flex items-center justify-between bg-indigo-50 text-indigo-800">
                <h3 className="text-xl font-black">任务变更追溯历史</h3>
                <button onClick={() => setShowHistoryModal(null)}><X size={24} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-8 space-y-6">
                {taskHistory.length === 0 ? (
                  <div className="text-center py-20 text-gray-400 font-bold">该任务暂无变更记录</div>
                ) : (
                  taskHistory.map((h, i) => (
                    <div key={i} className="relative pl-8 pb-6 border-l-2 border-indigo-100 last:pb-0">
                      <div className="absolute left-[-9px] top-0 w-4 h-4 rounded-full bg-indigo-500 border-4 border-white shadow-sm" />
                      <div className="bg-white border border-indigo-50 rounded-2xl p-5 shadow-sm">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <span className="text-xs font-black text-indigo-600 uppercase tracking-widest">{h.field_name === 'estimated_hours' ? '工时变更' : '时间变更'}</span>
                            <h4 className="font-bold text-gray-900 mt-1">{h.old_value} → {h.new_value}</h4>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${h.status === '已通过' ? 'bg-green-50 text-green-600' : h.status === '待审批' ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'}`}>{h.status}</span>
                        </div>
                        <div className="text-sm text-gray-600 bg-gray-50 p-4 rounded-xl mb-3 font-medium">变更原因：{h.reason}</div>
                        <div className="flex items-center gap-4 text-[10px] font-bold text-gray-400">
                          <span>申请人: {h.requester_name}</span>
                          <span>申请时间: {h.created_at}</span>
                          {h.reviewer_id && <span>审批人ID: {h.reviewer_id}</span>}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )
      }
      {previewMedia && <MediaPreview urls={previewMedia.urls} initialIndex={previewMedia.index} onClose={() => setPreviewMedia(null)} />}
    </div >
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
