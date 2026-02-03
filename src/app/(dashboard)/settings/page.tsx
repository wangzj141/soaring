"use client"

import { useState, useEffect } from "react"
import { Database, Cloud, Save, CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react"

export default function SettingsPage() {
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [status, setStatus] = useState<{ type: 'success' | 'error', msg: string } | null>(null)

    const [dbConfig, setDbConfig] = useState({
        type: 'SQLite',
        host: 'localhost',
        port: '3306',
        username: '',
        password: '',
        database: 'project_admin.db'
    })

    const [ossConfig, setOssConfig] = useState({
        region: 'oss-cn-hangzhou',
        accessKeyId: '',
        accessKeySecret: '',
        bucket: '',
        endpoint: ''
    })

    useEffect(() => {
        fetchSettings()
    }, [])

    const fetchSettings = async () => {
        try {
            const token = window.localStorage.getItem("token")
            const res = await fetch("http://localhost:3001/api/settings", {
                headers: { Authorization: `Bearer ${token}` }
            })
            const data = await res.json()
            if (data.success) {
                if (data.data.db) setDbConfig(data.data.db)
                if (data.data.oss) setOssConfig(data.data.oss)
            }
        } catch (e) {
            console.error("Failed to fetch settings", e)
        } finally {
            setLoading(false)
        }
    }

    const handleSave = async () => {
        setSaving(true)
        setStatus(null)
        try {
            const token = window.localStorage.getItem("token")
            const res = await fetch("http://localhost:3001/api/settings", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    db: dbConfig,
                    oss: ossConfig
                })
            })
            const data = await res.json()
            if (data.success) {
                setStatus({ type: 'success', msg: '设置已成功保存，部分配置可能需要重启服务生效' })
            } else {
                setStatus({ type: 'error', msg: data.message || '保存失败' })
            }
        } catch (e) {
            setStatus({ type: 'error', msg: '网络连接失败' })
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[60vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        )
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-black text-gray-900 tracking-tight">系统设置</h2>
                    <p className="text-gray-500 mt-1 uppercase text-xs font-black tracking-widest">System Configuration & Infrastructure</p>
                </div>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-2xl font-black text-sm shadow-xl shadow-blue-500/20 hover:bg-blue-700 transition-all active:scale-95 disabled:opacity-50"
                >
                    {saving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div> : <Save size={18} />}
                    {saving ? '正在保存...' : '保存配置'}
                </button>
            </div>

            {status && (
                <div className={`p-4 rounded-2xl border flex items-center gap-3 animate-in slide-in-from-top-2 duration-300 ${status.type === 'success' ? 'bg-green-50 border-green-100 text-green-700' : 'bg-red-50 border-red-100 text-red-700'
                    }`}>
                    {status.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                    <span className="text-sm font-bold">{status.msg}</span>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Database Config */}
                <section className="bg-white border border-gray-100 rounded-[2rem] p-8 shadow-sm space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100">
                            <Database size={24} />
                        </div>
                        <div>
                            <h3 className="text-lg font-black text-gray-900">数据库配置</h3>
                            <p className="text-[10px] text-gray-400 font-bold uppercase">Database Connection Storage</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">存储引擎</label>
                            <select
                                value={dbConfig.type}
                                onChange={e => setDbConfig({ ...dbConfig, type: e.target.value })}
                                className="w-full bg-gray-50 border-0 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-600 transition-all outline-none appearance-none"
                            >
                                <option value="SQLite">SQLite (本地文件)</option>
                                <option value="MySQL">MySQL (分布式集群)</option>
                                <option value="PostgreSQL">PostgreSQL (高级关系型)</option>
                            </select>
                        </div>

                        {dbConfig.type === 'SQLite' ? (
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">数据库文件名</label>
                                <input
                                    type="text"
                                    value={dbConfig.database}
                                    onChange={e => setDbConfig({ ...dbConfig, database: e.target.value })}
                                    className="w-full bg-gray-50 border-0 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-600 transition-all outline-none"
                                    placeholder="project_admin.db"
                                />
                            </div>
                        ) : (
                            <>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">主机地址</label>
                                        <input
                                            type="text"
                                            value={dbConfig.host}
                                            onChange={e => setDbConfig({ ...dbConfig, host: e.target.value })}
                                            className="w-full bg-gray-50 border-0 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-600 transition-all outline-none"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">端口</label>
                                        <input
                                            type="text"
                                            value={dbConfig.port}
                                            onChange={e => setDbConfig({ ...dbConfig, port: e.target.value })}
                                            className="w-full bg-gray-50 border-0 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-600 transition-all outline-none"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">数据库名称</label>
                                    <input
                                        type="text"
                                        value={dbConfig.database}
                                        onChange={e => setDbConfig({ ...dbConfig, database: e.target.value })}
                                        className="w-full bg-gray-50 border-0 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-600 transition-all outline-none"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">用户名</label>
                                        <input
                                            type="text"
                                            value={dbConfig.username}
                                            onChange={e => setDbConfig({ ...dbConfig, username: e.target.value })}
                                            className="w-full bg-gray-50 border-0 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-600 transition-all outline-none"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">密码</label>
                                        <input
                                            type="password"
                                            value={dbConfig.password}
                                            onChange={e => setDbConfig({ ...dbConfig, password: e.target.value })}
                                            className="w-full bg-gray-50 border-0 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-600 transition-all outline-none"
                                        />
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </section>

                {/* OSS Config */}
                <section className="bg-white border border-gray-100 rounded-[2rem] p-8 shadow-sm space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100">
                            <Cloud size={24} />
                        </div>
                        <div>
                            <h3 className="text-lg font-black text-gray-900">阿里云 OSS 配置</h3>
                            <p className="text-[10px] text-gray-400 font-bold uppercase">Object Storage Service</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Region (地域)</label>
                            <input
                                type="text"
                                value={ossConfig.region}
                                onChange={e => setOssConfig({ ...ossConfig, region: e.target.value })}
                                className="w-full bg-gray-50 border-0 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-600 transition-all outline-none"
                                placeholder="oss-cn-hangzhou"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">AccessKey ID</label>
                            <input
                                type="text"
                                value={ossConfig.accessKeyId}
                                onChange={e => setOssConfig({ ...ossConfig, accessKeyId: e.target.value })}
                                className="w-full bg-gray-50 border-0 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-600 transition-all outline-none"
                                placeholder="LTAI..."
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">AccessKey Secret</label>
                            <input
                                type="password"
                                value={ossConfig.accessKeySecret}
                                onChange={e => setOssConfig({ ...ossConfig, accessKeySecret: e.target.value })}
                                className="w-full bg-gray-50 border-0 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-600 transition-all outline-none"
                                placeholder="********"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Bucket 名称</label>
                            <input
                                type="text"
                                value={ossConfig.bucket}
                                onChange={e => setOssConfig({ ...ossConfig, bucket: e.target.value })}
                                className="w-full bg-gray-50 border-0 rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-600 transition-all outline-none"
                            />
                        </div>
                    </div>
                </section>
            </div>

            <div className="bg-amber-50 border border-amber-100 rounded-3xl p-6 flex flex-col md:flex-row items-center gap-4 text-amber-800">
                <ShieldCheck className="shrink-0" size={32} />
                <div className="text-sm font-bold">
                    <p>安全提示：系统设置涉及基础设施敏感信息。请确保只有可信的管理员拥有此页面的访问权限。AccessKey Secret 在加载后将不会以明文显示在页面上（仅在保存时覆盖）。</p>
                </div>
            </div>
        </div>
    )
}
