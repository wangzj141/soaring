"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  FileText,
  Home,
  Users,
  ChevronDown,
  Search,
  Settings,
  Package,
  GitBranch,
  Lightbulb,
  LayoutDashboard,
  Plus,
  ArrowRight,
  LogOut,
  Bug
} from "lucide-react"
import { useAuth } from "../hooks/use-auth"

const globalMenuItems = [
  {
    title: "产品矩阵",
    url: "/products",
    icon: Package,
  },
  {
    title: "全员管理",
    url: "/members",
    icon: Users,
  },
]

const productMenuItems = (id: string) => [
  {
    title: "产品驾驶舱",
    url: `/products/${id}/dashboard`,
    icon: LayoutDashboard,
  },
  {
    title: "需求池",
    url: `/products/${id}/backlog`,
    icon: Lightbulb,
  },
  {
    title: "迭代计划",
    url: `/products/${id}/iterations`,
    icon: GitBranch,
  },
  {
    title: "缺陷池",
    url: `/products/${id}/bugs`,
    icon: Bug,
  },
  {
    title: "团队中心",
    url: `/products/${id}/members`,
    icon: Users,
  },
]

export function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { checkPermission } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [products, setProducts] = useState<any[]>([])
  const [currentProduct, setCurrentProduct] = useState<any>(null)

  const productId = pathname.match(/\/products\/(\d+)/)?.[1]
  const isProductContext = !!productId

  useEffect(() => {
    const user = window.localStorage.getItem("currentUser")
    const token = window.localStorage.getItem("token")

    // 初始检查
    if (!token) {
      router.push("/login")
      return
    }

    if (user) {
      try { setCurrentUser(JSON.parse(user)) } catch (e) { }
    }
    fetchProducts()

    // 拦截全局 Fetch 错误
    const originalFetch = window.fetch
    window.fetch = async (...args) => {
      const response = await originalFetch(...args)
      if (response.status === 401) {
        logout()
      }
      return response
    }

    return () => {
      window.fetch = originalFetch
    }
  }, [])

  useEffect(() => {
    if (productId && products.length > 0) {
      const p = products.find(p => p.id === parseInt(productId))
      if (p) setCurrentProduct(p)
    } else {
      setCurrentProduct(null)
    }
  }, [productId, products])

  const fetchProducts = async () => {
    const token = window.localStorage.getItem("token")
    if (!token) return
    try {
      const res = await fetch("http://localhost:3001/api/products", {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (res.ok && data.success) setProducts(data.data || [])
    } catch (e) { }
  }

  const logout = () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem("isAuthenticated")
      window.localStorage.removeItem("token")
      window.localStorage.removeItem("currentUser")
      window.location.href = "/login" // 使用 location.href 确保彻底清除状态
    }
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans antialiased text-gray-900">
      {/* 1. Context Rail - 极致窄边栏 */}
      <div className="w-16 h-screen bg-gray-900 flex flex-col items-center py-6 gap-6 z-30 shadow-2xl">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-500/20 mb-4 cursor-pointer hover:scale-110 transition-transform">
          <Package className="h-5 w-5" />
        </div>

        {/* 全局入口 */}
        <button
          onClick={() => router.push('/products')}
          className={`group relative p-3 rounded-2xl transition-all ${!isProductContext ? 'bg-white/10 text-white shadow-inner' : 'text-gray-500 hover:text-white hover:bg-white/5'}`}
        >
          <Home size={22} />
          <div className="absolute left-full ml-4 px-2 py-1 bg-gray-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">全局管理</div>
        </button>

        {/* 分隔线 */}
        <div className="w-8 h-[1px] bg-white/10"></div>

        {/* 产品切换轨道 */}
        <div className="flex-1 w-full overflow-y-auto no-scrollbar flex flex-col items-center gap-4">
          {products.map(p => (
            <button
              key={p.id}
              onClick={() => router.push(`/products/${p.id}/dashboard`)} // 默认跳驾驶舱
              className={`group relative h-10 w-10 rounded-2xl flex items-center justify-center transition-all ${parseInt(productId || '0') === p.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 rotate-0' : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 hover:rotate-3'}`}
            >
              <span className="text-xs font-black uppercase">{p.name[0]}</span>
              <div className="absolute left-full ml-4 px-2 py-1 bg-gray-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">{p.name}</div>
            </button>
          ))}

          <button
            onClick={() => router.push('/products')}
            className="h-10 w-10 rounded-2xl border-2 border-dashed border-white/10 text-white/20 hover:border-white/30 hover:text-white/40 flex items-center justify-center transition-all"
          >
            <Plus size={18} />
          </button>
        </div>

        {/* 底部设置 */}
        <button
          onClick={() => router.push('/settings')}
          className="p-3 text-gray-500 hover:text-white transition-colors"
        >
          <Settings size={22} />
        </button>
      </div>

      {/* 2. Secondary Sidebar - 功能菜单窗格 */}
      <div className="w-60 h-screen bg-white border-r border-gray-100 flex flex-col z-20 shadow-sm animate-in slide-in-from-left duration-300">
        <div className="p-6 h-20 flex items-center border-b border-gray-50">
          <h2 className="text-xl font-black tracking-tighter text-gray-900 flex items-center gap-2">
            <span className="bg-blue-600 text-white px-2 py-0.5 rounded-lg text-sm">凌</span>
            凌空 <span className="text-[10px] text-gray-400 font-bold ml-1">SOARING</span>
          </h2>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-6">
          <div className="px-3 mb-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">{isProductContext ? currentProduct?.name : '全局视角'}</div>
          <nav className="space-y-1.5">
            {(isProductContext ? productMenuItems(productId!) : globalMenuItems).map((item) => {
              if (item.title === "全员管理" && !checkPermission('manage_users')) return null;
              return (
                <Link
                  key={item.title}
                  href={item.url}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-all font-bold text-sm ${pathname === item.url
                    ? "bg-blue-600/10 text-blue-600 shadow-sm"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                    }`}
                >
                  <item.icon className="h-4.5 w-4.5" />
                  <span>{item.title}</span>
                  {pathname === item.url && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-600"></div>}
                </Link>
              )
            })}
          </nav>

        </div>

        {/* 用户信息 */}
        <div className="p-4 bg-gray-50/50 border-t border-gray-50">
          <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border border-gray-100 shadow-sm">
            <div className="h-9 w-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black shadow-lg shadow-blue-500/20">
              {currentUser?.name?.[0] || "A"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-black text-gray-900 truncate leading-none mb-1">{currentUser?.name || "管理员"}</div>
              <div className="text-[10px] font-bold text-gray-400 uppercase leading-none">{currentUser?.role || "Admin"}</div>
            </div>
            <button
              onClick={logout}
              className="text-gray-300 hover:text-red-500 transition-colors"
              title="退出登录"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Content Area */}
      <main className="flex-1 h-screen overflow-y-auto bg-[#F8FAFC] relative">
        <div className="p-10 pb-24">
          {children}
        </div>
      </main>
    </div>
  )
}