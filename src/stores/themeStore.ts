/**
 * 主题状态管理
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { create } from 'zustand'
import Taro from '@tarojs/taro'

export type ThemeMode = 'light' | 'dark' | 'system'

interface ThemeState {
  themeMode: ThemeMode
  isDarkMode: boolean
  setThemeMode: (mode: ThemeMode) => void
  initTheme: () => void
}

// 获取系统主题
const getSystemTheme = (): boolean => {
  try {
    const systemInfo = Taro.getSystemInfoSync()
    return systemInfo.theme === 'dark'
  } catch {
    return false
  }
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  themeMode: 'light',
  isDarkMode: false,

  setThemeMode: (mode: ThemeMode) => {
    let isDark = false
    
    if (mode === 'system') {
      isDark = getSystemTheme()
    } else {
      isDark = mode === 'dark'
    }

    // 保存设置
    Taro.setStorageSync('themeMode', mode)
    
    // 更新导航栏颜色
    if (isDark) {
      Taro.setNavigationBarColor({
        frontColor: '#ffffff',
        backgroundColor: '#1a1a2e',
      })
    } else {
      Taro.setNavigationBarColor({
        frontColor: '#ffffff',
        backgroundColor: '#0A2E5C',
      })
    }

    set({ themeMode: mode, isDarkMode: isDark })
  },

  initTheme: () => {
    const savedMode = Taro.getStorageSync('themeMode') as ThemeMode || 'light'
    get().setThemeMode(savedMode)

    // 监听系统主题变化
    Taro.onThemeChange?.((result) => {
      const currentMode = get().themeMode
      if (currentMode === 'system') {
        set({ isDarkMode: result.theme === 'dark' })
      }
    })
  },
}))
