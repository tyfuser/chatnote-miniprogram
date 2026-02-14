/**
 * 登录授权页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useState } from 'react'
import { View, Text, Image, Input, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useAuthStore } from '../../stores'
import './index.scss'

export default function Auth() {
  const { wechatLogin, isLoading } = useAuthStore()
  const [inviteCode, setInviteCode] = useState('')
  const [showInviteInput, setShowInviteInput] = useState(false)

  const handleLogin = async () => {
    try {
      await wechatLogin(inviteCode || undefined)
      // 登录成功，跳转到首页
      Taro.switchTab({ url: '/pages/index/index' })
    } catch (error) {
      console.error('登录失败:', error)
    }
  }

  return (
    <View className='auth-page'>
      {/* Logo 和标题 */}
      <View className='auth-header'>
        <View className='auth-logo'>
          <Text className='logo-icon'>📝</Text>
        </View>
        <Text className='auth-title'>ChatNote</Text>
        <Text className='auth-subtitle'>AI 对话笔记管理</Text>
      </View>

      {/* 功能介绍 */}
      <View className='auth-features'>
        <View className='feature-item'>
          <Text className='feature-icon'>💬</Text>
          <View className='feature-text'>
            <Text className='feature-title'>对话笔记</Text>
            <Text className='feature-desc'>自动整理 AI 对话为结构化笔记</Text>
          </View>
        </View>
        <View className='feature-item'>
          <Text className='feature-icon'>🎴</Text>
          <View className='feature-text'>
            <Text className='feature-title'>知识卡片</Text>
            <Text className='feature-desc'>间隔重复算法，高效记忆知识点</Text>
          </View>
        </View>
        <View className='feature-item'>
          <Text className='feature-icon'>🤖</Text>
          <View className='feature-text'>
            <Text className='feature-title'>AI 助手</Text>
            <Text className='feature-desc'>基于你的笔记智能问答</Text>
          </View>
        </View>
        <View className='feature-item'>
          <Text className='feature-icon'>👥</Text>
          <View className='feature-text'>
            <Text className='feature-title'>知识社区</Text>
            <Text className='feature-desc'>分享笔记，与他人交流学习</Text>
          </View>
        </View>
      </View>

      {/* 内测码输入（可选） */}
      {showInviteInput ? (
        <View className='invite-section'>
          <Input
            className='invite-input'
            placeholder='输入内测码（可选）'
            value={inviteCode}
            onInput={(e) => setInviteCode(e.detail.value)}
          />
          <Text className='invite-hint'>
            内测用户可免费使用 AI 功能
          </Text>
        </View>
      ) : (
        <View className='invite-toggle' onClick={() => setShowInviteInput(true)}>
          <Text>有内测码？点击输入</Text>
        </View>
      )}

      {/* 登录按钮 */}
      <View className='auth-actions'>
        <Button
          className='login-btn'
          onClick={handleLogin}
          loading={isLoading}
          disabled={isLoading}
        >
          <Text className='btn-icon'>💚</Text>
          <Text>微信一键登录</Text>
        </Button>
      </View>

      {/* 协议 */}
      <View className='auth-agreement'>
        <Text className='agreement-text'>
          登录即表示同意
          <Text className='link'>《用户协议》</Text>
          和
          <Text className='link'>《隐私政策》</Text>
        </Text>
      </View>
    </View>
  )
}
