/**
 * 设置页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState } from 'react'
import { View, Text, Image, Switch } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useAuthStore } from '../../stores'
import { useThemeStore } from '../../stores/themeStore'
import { authApi } from '../../services/api'
import './index.scss'

interface ApiStatus {
  isBetaUser: boolean
  hasActiveKey: boolean
  dailyUsage: number
  dailyLimit: number
}

export default function Settings() {
  const { user, logout, isAuthenticated } = useAuthStore()
  const { isDarkMode, setThemeMode } = useThemeStore()
  const [apiStatus, setApiStatus] = useState<ApiStatus | null>(null)

  useEffect(() => {
    if (isAuthenticated) {
      fetchApiStatus()
    }
  }, [isAuthenticated])

  const fetchApiStatus = async () => {
    try {
      const data = await authApi.getApiStatus()
      setApiStatus(data)
    } catch (error) {
      console.error('获取 API 状态失败:', error)
    }
  }

  const handleEditProfile = () => {
    Taro.navigateTo({ url: '/pages/profile-edit/index' })
  }

  const handleAISettings = () => {
    Taro.navigateTo({ url: '/pages/ai-settings/index' })
  }

  const handleLogout = () => {
    Taro.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      confirmColor: '#E74C3C',
      success: (res) => {
        if (res.confirm) {
          logout()
        }
      }
    })
  }

  const handleClearCache = () => {
    Taro.showModal({
      title: '清除缓存',
      content: '确定要清除本地缓存吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await Taro.clearStorage()
            Taro.showToast({ title: '缓存已清除', icon: 'success' })
          } catch (error) {
            Taro.showToast({ title: '清除失败', icon: 'error' })
          }
        }
      }
    })
  }

  const handleFeedback = () => {
    Taro.showToast({ title: '功能开发中', icon: 'none' })
  }

  const handleAbout = () => {
    Taro.showModal({
      title: '关于 ChatNote',
      content: 'AI 对话笔记管理工具\n\n版本: 1.0.0\n作者: 小华同学 ai',
      showCancel: false,
    })
  }

  if (!user) {
    return (
      <View className='settings-page'>
        <View className='login-prompt'>
          <Text className='prompt-text'>请先登录</Text>
          <View className='login-btn' onClick={() => Taro.navigateTo({ url: '/pages/auth/index' })}>
            <Text>去登录</Text>
          </View>
        </View>
      </View>
    )
  }

  return (
    <View className='settings-page'>
      {/* 用户信息卡片 */}
      <View className='user-card' onClick={handleEditProfile}>
        <View className='user-info'>
          {user.avatar ? (
            <Image className='user-avatar' src={user.avatar} />
          ) : (
            <View className='user-avatar placeholder'>
              <Text>{user.name[0]}</Text>
            </View>
          )}
          <View className='user-details'>
            <Text className='user-name'>{user.name}</Text>
            <Text className='user-email'>{user.email}</Text>
            {user.bio && <Text className='user-bio'>{user.bio}</Text>}
          </View>
        </View>
        <Text className='edit-arrow'>›</Text>
      </View>

      {/* API 状态 */}
      <View className='section'>
        <Text className='section-title'>AI 设置</Text>
        <View className='section-content'>
          {apiStatus && (
            <View className='api-status'>
              <View className='status-row'>
                <Text className='status-label'>内测用户</Text>
                <Text className={`status-value ${apiStatus.isBetaUser ? 'active' : ''}`}>
                  {apiStatus.isBetaUser ? '是' : '否'}
                </Text>
              </View>
              <View className='status-row'>
                <Text className='status-label'>API 密钥</Text>
                <Text className={`status-value ${apiStatus.hasActiveKey ? 'active' : ''}`}>
                  {apiStatus.hasActiveKey ? '已分配' : '未分配'}
                </Text>
              </View>
              {apiStatus.hasActiveKey && (
                <View className='status-row'>
                  <Text className='status-label'>今日使用</Text>
                  <Text className='status-value'>
                    {apiStatus.dailyUsage} / {apiStatus.dailyLimit}
                  </Text>
                </View>
              )}
            </View>
          )}
          <View className='setting-item' onClick={handleAISettings}>
            <Text className='setting-label'>配置 API 密钥</Text>
            <Text className='setting-arrow'>›</Text>
          </View>
        </View>
      </View>

      {/* 设置选项 */}
      <View className='section'>
        <Text className='section-title'>通用设置</Text>
        <View className='section-content'>
          <View className='setting-item'>
            <Text className='setting-label'>深色模式</Text>
            <Switch 
              checked={isDarkMode} 
              onChange={(e) => setThemeMode(e.detail.value ? 'dark' : 'light')}
              color='#f59e0b' 
            />
          </View>
          <View className='setting-item' onClick={handleClearCache}>
            <Text className='setting-label'>清除缓存</Text>
            <Text className='setting-arrow'>›</Text>
          </View>
        </View>
      </View>

      {/* 帮助与反馈 */}
      <View className='section'>
        <Text className='section-title'>帮助与反馈</Text>
        <View className='section-content'>
          <View className='setting-item' onClick={handleFeedback}>
            <Text className='setting-label'>意见反馈</Text>
            <Text className='setting-arrow'>›</Text>
          </View>
          <View className='setting-item' onClick={handleAbout}>
            <Text className='setting-label'>关于我们</Text>
            <Text className='setting-arrow'>›</Text>
          </View>
        </View>
      </View>

      {/* 退出登录 */}
      <View className='logout-btn' onClick={handleLogout}>
        <Text>退出登录</Text>
      </View>

      {/* 版本信息 */}
      <View className='version-info'>
        <Text>ChatNote v1.0.0</Text>
      </View>
    </View>
  )
}
