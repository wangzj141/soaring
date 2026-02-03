"use client"

import React, { useEffect, useState, Suspense } from "react"
import { Search, Plus, CheckSquare, User, Clock, Flag, Filter, X, Trash2, Edit2, Calendar } from "lucide-react"
import { useSearchParams } from "next/navigation"

type Task = {
  id: number
  title: string
  description: string
  status: string
  priority: string
  assignee_id: number
  assignee_name: string
  requirement_id: number
  requirement_title: string
  iteration_id: number
  estimated_hours: number
  due_date: string
}

type Requirement = { id: number; title: string }
type Iteration = { id: number; name: string }
type Member = { id: number; name: string }

function TasksContent() {
  const searchParams = useSearchParams()
  const filterIterationId = searchParams.get("iterationId")

  const [tasks, setTasks] = useState<Task[]>([])
  const [requirements, setRequirements] = useState<Requirement[]>([])
  const [iterations, setIterations] = useState<Iteration[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showAdd, setShowAdd] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [newTask, setNewTask] = useState({ 
    title: "", 
    description: "", 
    requirement_id: "", 
    iteration_id: filterIterationId || "", 
    assignee_id: "", 
    priority: "中", 
    estimated_hours: 0, 
    due_date: "" 
  })

  const fetchTasks = async () => {
    if (typeof window === 'undefined') return
    setLoading(true)
    try {
      const token = window.localStorage.getItem("token")
      const url = filterIterationId 
        ? `http://localhost:3001/api/tasks?iterationId=${filterIterationId}`
        : "http://localhost:3001/api/tasks"

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setTasks(data.data || [])
      }
    } catch (e) {
      console.error("Fetch tasks failed", e)
    } finally {
      setLoading(false)
    }
  }

  const fetchFormData = async () => {
    try {
      const token = window.localStorage.getItem("token")
      const headers = { Authorization: `Bearer ${token}` }
      
      const [resReq, resIter, resMem] = await Promise.all([
        fetch("http://localhost:3001/api/requirements", { headers }),
        fetch("http://localhost:3001/api/iterations", { headers }),
        fetch("http://localhost:3001/api/users", { headers })
      ])
      
      const [reqs, iters, mems] = await Promise.all([
        resReq.json(), resIter.json(), resMem.json()
      ])
      
      if (reqs.success) setRequirements(reqs.data)
      if (iters.success) setIterations(iters.data)
      if (mems.success) setMembers(mems.data)
    } catch (e) {
      console.error("Fetch form data failed", e)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks()
      fetchFormData()
    }, 150)
    return () => clearTimeout(timer)
  }, [filterIterationId])

  const handleAddTask = async () => {
    if (!newTask.title) return alert("请输入任务标题")
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch("http://localhost:3001/api/tasks", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(newTask)
      })
      if (res.ok) {
        setShowAdd(false)
        setNewTask({ title: "", description: "", requirement_id: "", iteration_id: filterIterationId || "", assignee_id: "", priority: "中", estimated_hours: 0, due_date: "" })
        fetchTasks()
      }
    } catch (e) {
      alert("服务器错误")
    }
  }

  const handleUpdateTask = async () => {
    if (!editingTask) return
    try {
      const token = window.localStorage.getItem("token")
      const res = await fetch(`http://localhost:3001/api/tasks/${editingTask.id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(editingTask)
      })
      if (res.ok) {
        setEditingTask(null)
        fetchTasks()
      }
    } catch (e) {
      alert("更新失败")
    }
  }

  const handleDeleteTask = async (id: number) => {
    if (!confirm("确定要删除该任务吗？")) return
    try {
      const token = window.localStorage.getItem("token")
      await fetch(`http://localhost:3001/api/tasks/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      })
      fetchTasks()
    } catch (e) {
      alert("删除失败")
    }
  }

  const filtered = tasks.filter(t => 
    t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.requirement_title?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const getPriorityColor = (p: string) => {
    switch (p) {
      case "高": return "text-red-500"
      case "中": return "text-amber-500"
      case "低": return "text-blue-500"
      default: return "text-gray-400"
    }
  }

  const getStatusStyle = (s: string) => {
    switch (s) {
      case "进行中": return "bg-blue-600 text-white border-blue-600"
      case "待处理": return "bg-gray-100 text-gray-600 border-gray-200"
      case "测试中": return "bg-purple-100 text-purple-700 border-purple-200"
      case "已完成": return "bg-green-100 text-green-700 border-green-200"
      default: return "bg-gray-50 text-gray-500 border-gray-200"
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900">
            {filterIterationId ? "迭代关联任务" : "任务看板"}
          </h2>
          <p className="text-gray-500 mt-1">拆解开发任务，高效协作交付</p>
        </div>
        <button 
          onClick={() => setShowAdd(true)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95"
        >
          <Plus size={18} />
          拆解任务
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text"
            placeholder="搜索任务标题、需求关联..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="divide-y divide-gray-50">
          {loading ? (
             Array(3).fill(0).map((_, i) => (
                <div key={i} className="p-6 animate-pulse bg-gray-50/30"><div className="h-4 bg-gray-100 rounded w-3/4"></div></div>
              ))
          ) : filtered.length === 0 ? (
            <div className="py-20 text-center">
              <CheckSquare size={48} className="mx-auto text-gray-200 mb-3" />
              <p className="text-gray-400">当前没有匹配的任务</p>
            </div>
          ) : filtered.map(task => (
            <div key={task.id} className="p-5 hover:bg-blue-50/30 transition-colors group flex items-start justify-between gap-4">
              <div className="flex-1 flex gap-4">
                <div 
                  className={`mt-1 h-5 w-5 rounded-md flex items-center justify-center border-2 cursor-pointer transition-colors ${task.status === '已完成' ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300'}`}
                  onClick={() => {
                    const nextStatus = task.status === '已完成' ? '待处理' : '已完成'
                    setEditingTask({...task, status: nextStatus})
                  }}
                >
                  {task.status === '已完成' && <CheckSquare size={12} className="w-3 h-3" />}
                </div>
                <div>
                  <h3 className={`font-semibold text-gray-900 mb-1 ${task.status === '已完成' ? 'line-through text-gray-400' : ''}`}>
                    {task.title}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span className="flex items-center gap-1"><Flag size={12} className={getPriorityColor(task.priority)}/> {task.priority}</span>
                    <span className="text-gray-300">|</span>
                    <span className="flex items-center gap-1 font-medium text-gray-700">{task.requirement_title || "独立任务"}</span>
                    <span className="text-gray-300">|</span>
                    <span className="flex items-center gap-1"><Clock size={12}/> {task.estimated_hours || 0}h</span>
                    {task.due_date && (
                      <>
                        <span className="text-gray-300">|</span>
                        <span className="flex items-center gap-1 text-red-400 font-medium"><Calendar size={12}/> {task.due_date} 截止</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 px-3 py-1 bg-white border border-gray-200 rounded-full text-xs font-medium text-gray-600">
                  <User size={12} />
                  {task.assignee_name || "未指派"}
                </div>
                <span className={`px-2.5 py-1 text-[11px] font-bold rounded-md border ${getStatusStyle(task.status)}`}>
                  {task.status}
                </span>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setEditingTask(task)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Edit2 size={16}/></button>
                  <button onClick={() => handleDeleteTask(task.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={16}/></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 新增任务弹窗 */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b flex items-center justify-between bg-gray-50">
              <h3 className="text-xl font-bold text-gray-900">创建新任务</h3>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">任务标题 *</label>
                <input 
                  className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" 
                  value={newTask.title}
                  onChange={e => setNewTask({...newTask, title: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">关联需求</label>
                  <select className="w-full p-2.5 border border-gray-200 rounded-lg bg-white" value={newTask.requirement_id} onChange={e => setNewTask({...newTask, requirement_id: e.target.value})}>
                    <option value="">独立任务</option>
                    {requirements.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">关联迭代</label>
                  <select className="w-full p-2.5 border border-gray-200 rounded-lg bg-white" value={newTask.iteration_id} onChange={e => setNewTask({...newTask, iteration_id: e.target.value})}>
                    <option value="">请选择迭代</option>
                    {iterations.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">指派给</label>
                  <select className="w-full p-2.5 border border-gray-200 rounded-lg bg-white" value={newTask.assignee_id} onChange={e => setNewTask({...newTask, assignee_id: e.target.value})}>
                    <option value="">未指派</option>
                    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">优先级</label>
                  <select className="w-full p-2.5 border border-gray-200 rounded-lg bg-white" value={newTask.priority} onChange={e => setNewTask({...newTask, priority: e.target.value})}>
                    <option value="高">高</option><option value="中">中</option><option value="低">低</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">预估工时 (h)</label>
                  <input type="number" className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" value={newTask.estimated_hours} onChange={e => setNewTask({...newTask, estimated_hours: parseInt(e.target.value) || 0})} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">计划完成日期</label>
                  <input type="date" className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" value={newTask.due_date} onChange={e => setNewTask({...newTask, due_date: e.target.value})} />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t">
              <button className="px-5 py-2 text-gray-600 font-bold" onClick={() => setShowAdd(false)}>取消</button>
              <button className="px-5 py-2 bg-blue-600 text-white font-bold rounded-lg shadow-sm" onClick={handleAddTask}>创建任务</button>
            </div>
          </div>
        </div>
      )}

      {/* 编辑任务弹窗 */}
      {editingTask && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b flex items-center justify-between bg-blue-50 text-blue-700">
              <h3 className="text-xl font-bold text-gray-900">修改任务</h3>
              <button onClick={() => setEditingTask(null)}><X size={24} /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-gray-700">任务标题 *</label>
                <input className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" value={editingTask.title} onChange={e => setEditingTask({...editingTask, title: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">状态</label>
                  <select className="w-full p-2.5 border border-gray-200 rounded-lg bg-white" value={editingTask.status} onChange={e => setEditingTask({...editingTask, status: e.target.value})}>
                    <option value="待处理">待处理</option><option value="进行中">进行中</option><option value="测试中">测试中</option><option value="已完成">已完成</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">指派给</label>
                  <select className="w-full p-2.5 border border-gray-200 rounded-lg bg-white" value={editingTask.assignee_id || ""} onChange={e => setEditingTask({...editingTask, assignee_id: parseInt(e.target.value)})}>
                    <option value="">未指派</option>
                    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">预估工时 (h)</label>
                  <input type="number" className="w-full p-2.5 border border-gray-200 rounded-lg" value={editingTask.estimated_hours} onChange={e => setEditingTask({...editingTask, estimated_hours: parseInt(e.target.value) || 0})} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-gray-700">计划完成日期</label>
                  <input type="date" className="w-full p-2.5 border border-gray-200 rounded-lg" value={editingTask.due_date || ""} onChange={e => setEditingTask({...editingTask, due_date: e.target.value})} />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t">
              <button className="px-5 py-2 text-gray-600 font-bold" onClick={() => setEditingTask(null)}>取消</button>
              <button className="px-5 py-2 bg-blue-600 text-white font-bold rounded-lg shadow-sm" onClick={handleUpdateTask}>保存修改</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function TasksPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading...</div>}>
      <TasksContent />
    </Suspense>
  )
}
