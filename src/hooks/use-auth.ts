"use client"

import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { hasPermission, Permission } from "../lib/permissions"

export function useAuth() {
  const router = useRouter()
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  useEffect(() => {
    if (!isClient) return

    const checkAuth = async () => {
      if (typeof window === 'undefined') return

      const token = window.localStorage.getItem("token")
      const isAuthenticated = window.localStorage.getItem("isAuthenticated")

      if (!token || !isAuthenticated) {
        router.push("/login")
        return
      }

      try {
        // 验证 token 是否有效
        const response = await fetch('http://localhost:3001/api/auth/verify', {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        })

        if (response.status === 401 || response.status === 403) {
          // token 无效 or 过期，清除存储并跳转到登录页
          window.localStorage.removeItem("isAuthenticated")
          window.localStorage.removeItem("token")
          window.localStorage.removeItem("currentUser")
          router.push("/login")
        }
      } catch (error) {
        // 网络错误，暂时允许访问
        console.error('Auth check failed:', error)
      }
    }

    const timer = setTimeout(checkAuth, 100) // 延迟执行
    return () => clearTimeout(timer)
  }, [router, isClient])

  const logout = () => {
    if (typeof window === 'undefined') return

    window.localStorage.removeItem("isAuthenticated")
    window.localStorage.removeItem("token")
    window.localStorage.removeItem("currentUser")
    router.push("/login")
  }

  const getCurrentUser = () => {
    if (typeof window === 'undefined') return null

    const user = window.localStorage.getItem("currentUser")
    return user ? JSON.parse(user) : null
  }

  const getToken = () => {
    if (typeof window === 'undefined') return null

    return window.localStorage.getItem("token")
  }

  const isAuthenticated = isClient && typeof window !== 'undefined' ? !!window.localStorage.getItem("isAuthenticated") : false

  const checkPermission = (permission: Permission) => {
    const user = getCurrentUser()
    return hasPermission(user?.role, permission)
  }

  return {
    logout,
    getCurrentUser,
    getToken,
    isAuthenticated,
    checkPermission
  }
}