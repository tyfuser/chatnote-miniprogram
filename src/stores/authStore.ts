/**
 * 认证状态管理
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { create } from 'zustand'
import Taro from '@tarojs/taro'
import { authApi } from '../services/api'
import type { User } from '../types'

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  isInitialized: boolean
  
  // Actions
  initialize: () => Promise<void>
  wechatLogin: (inviteCode?: string) => Promise<void>
  updateProfile: (data: { name?: string; avatar?: string; bio?: string }) => Promise<void>
  logout: () => void
  setUser: (user: User) => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,

  /**
   * 初始化认证状态
   */
  initialize: async () => {
    const token = Taro.getStorageSync('token')
    
    if (!token) {
      set({ isInitialized: true, isAuthenticated: false })
      return
    }

    set({ isLoading: true, token })

    try {
      const user = await authApi.getMe()
      set({
        user,
        isAuthenticated: true,
        isLoading: false,
        isInitialized: true,
      })
    } catch (error) {
      console.error('[AuthStore] 初始化失败:', error)
      // Token 无效，清除
      Taro.removeStorageSync('token')
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        isInitialized: true,
      })
    }
  },

  /**
   * 微信登录
   */
  wechatLogin: async (inviteCode?: string) => {
    set({ isLoading: true })

    try {
      // 1. 调用微信登录获取 code
      const loginRes = await Taro.login()
      
      if (!loginRes.code) {
        throw new Error('微信登录失败，请重试')
      }

      // 2. 获取用户信息（可选）
      let userInfo: { nickName?: string; avatarUrl?: string } | undefined
      
      try {
        // 尝试获取用户信息
        const setting = await Taro.getSetting()
        if (setting.authSetting['scope.userInfo']) {
          const profileRes = await Taro.getUserProfile({
            desc: '用于完善会员资料',
          })
          userInfo = {
            nickName: profileRes.userInfo.nickName,
            avatarUrl: profileRes.userInfo.avatarUrl,
          }
        }
      } catch (e) {
        // 用户拒绝授权，继续登录但不获取详细信息
        console.log('[AuthStore] 用户未授权获取信息')
      }

      // 3. 调用后端接口登录
      const result = await authApi.wechatLogin(loginRes.code, userInfo, inviteCode)

      // 4. 保存 token
      Taro.setStorageSync('token', result.token)

      set({
        user: result.user,
        token: result.token,
        isAuthenticated: true,
        isLoading: false,
      })

      // 5. 提示信息
      if (result.isNewUser) {
        Taro.showToast({
          title: '欢迎加入 ChatNote！',
          icon: 'success',
        })
      } else {
        Taro.showToast({
          title: '登录成功',
          icon: 'success',
        })
      }

    } catch (error: unknown) {
      console.error('[AuthStore] 微信登录失败:', error)
      set({ isLoading: false })
      
      const errorMessage = error instanceof Error ? error.message : '登录失败，请重试'
      Taro.showToast({
        title: errorMessage,
        icon: 'error',
      })
      
      throw error
    }
  },

  /**
   * 更新个人资料
   */
  updateProfile: async (data) => {
    try {
      const user = await authApi.updateProfile(data)
      set({ user })
      
      Taro.showToast({
        title: '更新成功',
        icon: 'success',
      })
    } catch (error) {
      console.error('[AuthStore] 更新资料失败:', error)
      throw error
    }
  },

  /**
   * 登出
   */
  logout: () => {
    Taro.removeStorageSync('token')
    set({
      user: null,
      token: null,
      isAuthenticated: false,
    })
    
    // 跳转到登录页
    Taro.reLaunch({ url: '/pages/auth/index' })
  },

  /**
   * 设置用户信息
   */
  setUser: (user) => {
    set({ user })
  },
}))
