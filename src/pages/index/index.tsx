/**
 * 首页（Dashboard）- Apple 风格设计
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState } from 'react'
import { View, Text, ScrollView, Image } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { useAuthStore } from '../../stores'
import { statsApi, categoryApi, cardApi, conversationApi } from '../../services/api'
import type { Category, Conversation } from '../../types'
import './index.scss'

interface Stats {
  conversations: number
  cards: number
  categories: number
  posts: number
  reviewedToday: number
}

interface CardStats {
  total: number
  dueToday: number
  reviewed: number
  mastered: number
}

export default function Index() {
  const { user, isAuthenticated, isInitialized, initialize } = useAuthStore()
  const [stats, setStats] = useState<Stats | null>(null)
  const [cardStats, setCardStats] = useState<CardStats | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [recentNotes, setRecentNotes] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isInitialized) {
      initialize()
    }
  }, [isInitialized, initialize])

  useDidShow(() => {
    if (isAuthenticated) {
      fetchData()
    }
  })

  useEffect(() => {
    if (isInitialized && !isAuthenticated) {
      Taro.redirectTo({ url: '/pages/auth/index' })
    }
  }, [isInitialized, isAuthenticated])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [statsRes, cardStatsRes, categoriesRes, notesRes] = await Promise.all([
        statsApi.getUserStats(),
        cardApi.getStats(),
        categoryApi.getAll(),
        conversationApi.getAll({ limit: 5 }),
      ])
      setStats(statsRes)
      setCardStats(cardStatsRes)
      setCategories(categoriesRes)
      setRecentNotes(notesRes.data || [])
    } catch (error) {
      console.error('获取数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const navigateTo = (url: string) => {
    if (url.startsWith('/pages/notes') || url.startsWith('/pages/cards') || 
        url.startsWith('/pages/community') || url.startsWith('/pages/settings')) {
      Taro.switchTab({ url })
    } else {
      Taro.navigateTo({ url })
    }
  }

  if (!isInitialized || loading) {
    return (
      <View className='loading-page'>
        <View className='loading-spinner' />
      </View>
    )
  }

  return (
    <ScrollView scrollY className='index-page'>
      {/* 欢迎区域 - Apple 风格大标题 */}
      <View className='header'>
        <View className='greeting'>
          <Text className='greeting-text'>{getGreeting()}，</Text>
          <Text className='user-name'>{user?.name || '用户'}</Text>
        </View>
        <View className='avatar' onClick={() => navigateTo('/pages/settings/index')}>
          {user?.avatar ? (
            <Image className='avatar-img' src={user.avatar} mode='aspectFill' />
          ) : (
            <Text className='avatar-text'>{(user?.name || '用')[0]}</Text>
          )}
        </View>
      </View>

      {/* 今日复习 CTA - 渐变卡片 */}
      {cardStats && cardStats.dueToday > 0 && (
        <View className='review-cta' onClick={() => navigateTo('/pages/card-review/index')}>
          <View className='cta-icon'>
            <Text className='icon-text'>✨</Text>
          </View>
          <View className='cta-content'>
            <Text className='cta-title'>开始今日复习</Text>
            <Text className='cta-subtitle'>有 {cardStats.dueToday} 张卡片等待复习</Text>
          </View>
          <Text className='cta-arrow'>→</Text>
        </View>
      )}

      {/* 统计卡片 - 横向布局 */}
      <View className='stats-section'>
        <View className='stat-card' onClick={() => navigateTo('/pages/notes/index')}>
          <View className='stat-icon primary'>
            <Text>📝</Text>
          </View>
          <View className='stat-info'>
            <Text className='stat-value'>{stats?.conversations || 0}</Text>
            <Text className='stat-label'>笔记总数</Text>
          </View>
        </View>

        <View className='stat-card' onClick={() => navigateTo('/pages/cards/index')}>
          <View className='stat-icon emerald'>
            <Text>🎴</Text>
          </View>
          <View className='stat-info'>
            <Text className='stat-value'>{cardStats?.total || 0}</Text>
            <Text className='stat-label'>知识卡片</Text>
          </View>
        </View>

        <View className='stat-card'>
          <View className='stat-icon amber'>
            <Text>⏰</Text>
          </View>
          <View className='stat-info'>
            <Text className='stat-value'>{cardStats?.dueToday || 0}</Text>
            <Text className='stat-label'>待复习</Text>
          </View>
        </View>

        <View className='stat-card'>
          <View className='stat-icon violet'>
            <Text>📈</Text>
          </View>
          <View className='stat-info'>
            <Text className='stat-value'>{stats?.reviewedToday || 0}</Text>
            <Text className='stat-label'>今日已复习</Text>
          </View>
        </View>
      </View>

      {/* 快捷功能 */}
      <View className='section'>
        <Text className='section-title'>快捷功能</Text>
        <View className='quick-grid'>
          <View className='quick-item' onClick={() => navigateTo('/pages/ai-assistant/index')}>
            <View className='quick-icon ai'>
              <Text>🤖</Text>
            </View>
            <Text className='quick-label'>AI 助手</Text>
          </View>
          <View className='quick-item' onClick={() => navigateTo('/pages/card-review/index')}>
            <View className='quick-icon review'>
              <Text>📖</Text>
            </View>
            <Text className='quick-label'>卡片复习</Text>
          </View>
          <View className='quick-item' onClick={() => navigateTo('/pages/mindmaps/index')}>
            <View className='quick-icon mindmap'>
              <Text>🗺️</Text>
            </View>
            <Text className='quick-label'>思维导图</Text>
          </View>
          <View className='quick-item' onClick={() => navigateTo('/pages/doc-upload/index')}>
            <View className='quick-icon doc'>
              <Text>📄</Text>
            </View>
            <Text className='quick-label'>文档解析</Text>
          </View>
        </View>
      </View>

      {/* 最近笔记 */}
      {recentNotes.length > 0 && (
        <View className='section'>
          <View className='section-header'>
            <Text className='section-title'>最近笔记</Text>
            <Text className='section-link' onClick={() => navigateTo('/pages/notes/index')}>查看全部</Text>
          </View>
          <View className='notes-card'>
            {recentNotes.slice(0, 4).map((note, index) => (
              <View 
                key={note.id} 
                className={`note-item ${index === recentNotes.slice(0, 4).length - 1 ? 'last' : ''}`}
                onClick={() => navigateTo(`/pages/note-detail/index?id=${note.id}`)}
              >
                <View 
                  className='note-dot'
                  style={{ backgroundColor: note.category?.color || '#a8a29e' }}
                />
                <View className='note-content'>
                  <Text className='note-title'>{note.title || '未命名笔记'}</Text>
                  <Text className='note-meta'>
                    {note.category?.name || '未分类'} · {note._count?.messages || 0} 条消息
                  </Text>
                </View>
                <Text className='note-arrow'>›</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* 知识分区 */}
      {categories.length > 0 && (
        <View className='section'>
          <View className='section-header'>
            <Text className='section-title'>知识分区</Text>
            <Text className='section-link' onClick={() => navigateTo('/pages/category-manage/index')}>管理</Text>
          </View>
          <View className='categories-grid'>
            {categories.slice(0, 6).map((category) => (
              <View 
                key={category.id} 
                className='category-card'
                onClick={() => navigateTo(`/pages/notes/index?categoryId=${category.id}`)}
              >
                <View 
                  className='category-dot'
                  style={{ backgroundColor: category.color }}
                />
                <View className='category-info'>
                  <Text className='category-name'>{category.name}</Text>
                  <Text className='category-count'>{category._count?.conversations || 0} 篇</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* AI 助手推广卡片 */}
      <View className='section'>
        <View className='ai-promo' onClick={() => navigateTo('/pages/ai-assistant/index')}>
          <View className='promo-content'>
            <View className='promo-icon'>
              <Text>✨</Text>
            </View>
            <View className='promo-text'>
              <Text className='promo-title'>AI 智能助手</Text>
              <Text className='promo-desc'>基于你的笔记回答问题</Text>
            </View>
          </View>
          <Text className='promo-arrow'>→</Text>
          <View className='promo-bg-circle' />
          <View className='promo-bg-circle small' />
        </View>
      </View>

      <View className='safe-bottom' />
    </ScrollView>
  )
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 6) return '凌晨好'
  if (hour < 9) return '早上好'
  if (hour < 12) return '上午好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  if (hour < 22) return '晚上好'
  return '深夜好'
}
