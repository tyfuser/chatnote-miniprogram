/**
 * 笔记列表页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState, useCallback } from 'react'
import { View, Text, ScrollView, Input, Picker } from '@tarojs/components'
import Taro, { useRouter, useDidShow } from '@tarojs/taro'
import { conversationApi, categoryApi } from '../../services/api'
import type { Conversation, Category } from '../../types'
import './index.scss'

const PLATFORM_OPTIONS = [
  { label: '全部平台', value: '' },
  { label: 'ChatGPT', value: 'chatgpt' },
  { label: 'Claude', value: 'claude' },
  { label: '豆包', value: 'doubao' },
  { label: 'Gemini', value: 'gemini' },
  { label: '其他', value: 'other' },
]

export default function Notes() {
  const router = useRouter()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  
  // 筛选条件
  const [searchText, setSearchText] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>(router.params.categoryId || '')
  const [selectedPlatform, setSelectedPlatform] = useState('')

  useEffect(() => {
    fetchCategories()
  }, [])

  useDidShow(() => {
    // 页面显示时刷新数据
    handleRefresh()
  })

  const fetchCategories = async () => {
    try {
      const data = await categoryApi.getAll()
      setCategories(data)
    } catch (error) {
      console.error('获取分区失败:', error)
    }
  }

  const fetchConversations = useCallback(async (pageNum = 1, refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true)
      } else if (pageNum === 1) {
        setLoading(true)
      }

      const params: Record<string, unknown> = {
        page: pageNum,
        limit: 20,
      }

      if (selectedCategory) {
        params.categoryId = selectedCategory
      }
      if (selectedPlatform) {
        params.platform = selectedPlatform
      }
      if (searchText) {
        params.search = searchText
      }

      const result = await conversationApi.getAll(params)
      
      if (pageNum === 1) {
        setConversations(result.data)
      } else {
        setConversations(prev => [...prev, ...result.data])
      }
      
      setHasMore(result.data.length >= 20)
      setPage(pageNum)
    } catch (error) {
      console.error('获取笔记失败:', error)
      Taro.showToast({ title: '获取失败', icon: 'error' })
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [selectedCategory, selectedPlatform, searchText])

  useEffect(() => {
    fetchConversations(1)
  }, [selectedCategory, selectedPlatform])

  const handleRefresh = () => {
    fetchConversations(1, true)
  }

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchConversations(page + 1)
    }
  }

  const handleSearch = () => {
    fetchConversations(1)
  }

  const handleCategoryChange = (e: { detail: { value: number } }) => {
    const index = e.detail.value
    if (index === 0) {
      setSelectedCategory('')
    } else {
      setSelectedCategory(categories[index - 1]?.id || '')
    }
  }

  const handlePlatformChange = (e: { detail: { value: number } }) => {
    setSelectedPlatform(PLATFORM_OPTIONS[e.detail.value].value)
  }

  const navigateToDetail = (id: string) => {
    Taro.navigateTo({ url: `/pages/note-detail/index?id=${id}` })
  }

  const getPlatformIcon = (platform: string): string => {
    const icons: Record<string, string> = {
      chatgpt: '🤖',
      claude: '🧠',
      doubao: '🫘',
      gemini: '✨',
      other: '💬',
    }
    return icons[platform] || '💬'
  }

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
    if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`
    
    return `${date.getMonth() + 1}/${date.getDate()}`
  }

  const categoryOptions = ['全部分区', ...categories.map(c => c.name)]
  const platformLabels = PLATFORM_OPTIONS.map(p => p.label)

  return (
    <View className='notes-page'>
      {/* 搜索和筛选 */}
      <View className='filter-section'>
        <View className='search-bar'>
          <Text className='search-icon'>🔍</Text>
          <Input
            className='search-input'
            placeholder='搜索笔记...'
            value={searchText}
            onInput={(e) => setSearchText(e.detail.value)}
            onConfirm={handleSearch}
          />
        </View>
        <View className='filters'>
          <Picker
            mode='selector'
            range={categoryOptions}
            onChange={handleCategoryChange}
          >
            <View className='filter-btn'>
              <Text>{selectedCategory ? categories.find(c => c.id === selectedCategory)?.name : '全部分区'}</Text>
              <Text className='arrow'>▼</Text>
            </View>
          </Picker>
          <Picker
            mode='selector'
            range={platformLabels}
            onChange={handlePlatformChange}
          >
            <View className='filter-btn'>
              <Text>{PLATFORM_OPTIONS.find(p => p.value === selectedPlatform)?.label || '全部平台'}</Text>
              <Text className='arrow'>▼</Text>
            </View>
          </Picker>
        </View>
      </View>

      {/* 笔记列表 */}
      <ScrollView
        scrollY
        className='notes-list'
        refresherEnabled
        refresherTriggered={refreshing}
        onRefresherRefresh={handleRefresh}
        onScrollToLower={handleLoadMore}
      >
        {loading && conversations.length === 0 ? (
          <View className='loading'>
            <Text>加载中...</Text>
          </View>
        ) : conversations.length === 0 ? (
          <View className='empty-state'>
            <Text className='empty-icon'>📝</Text>
            <Text className='empty-text'>暂无笔记</Text>
            <Text className='empty-hint'>使用浏览器插件同步对话</Text>
          </View>
        ) : (
          <>
            {conversations.map((conv) => (
              <View 
                key={conv.id} 
                className='note-card'
                onClick={() => navigateToDetail(conv.id)}
              >
                <View className='note-header'>
                  <Text className='platform-icon'>{getPlatformIcon(conv.platform)}</Text>
                  <Text className='note-title'>{conv.title}</Text>
                </View>
                {conv.note && (
                  <Text className='note-preview'>{conv.note.slice(0, 100)}</Text>
                )}
                <View className='note-footer'>
                  {conv.category && (
                    <View className='category-tag' style={{ borderColor: conv.category.color }}>
                      <View className='tag-dot' style={{ backgroundColor: conv.category.color }} />
                      <Text>{conv.category.name}</Text>
                    </View>
                  )}
                  <Text className='note-time'>{formatDate(conv.updatedAt)}</Text>
                </View>
              </View>
            ))}
            {loading && (
              <View className='loading-more'>
                <Text>加载中...</Text>
              </View>
            )}
            {!hasMore && conversations.length > 0 && (
              <View className='no-more'>
                <Text>没有更多了</Text>
              </View>
            )}
          </>
        )}
        <View className='safe-area-bottom' />
      </ScrollView>
    </View>
  )
}
