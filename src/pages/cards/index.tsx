/**
 * 知识卡片列表页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState, useCallback } from 'react'
import { View, Text, ScrollView, Input, Picker } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { cardApi, categoryApi, folderApi } from '../../services/api'
import type { KnowledgeCard, Category, CardFolder } from '../../types'
import './index.scss'

export default function Cards() {
  const [cards, setCards] = useState<KnowledgeCard[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [folders, setFolders] = useState<CardFolder[]>([])
  const [stats, setStats] = useState({ total: 0, dueToday: 0, reviewed: 0, mastered: 0 })
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  
  // 筛选
  const [searchText, setSearchText] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedFolder, setSelectedFolder] = useState('')

  useEffect(() => {
    fetchCategories()
    fetchStats()
  }, [])

  useDidShow(() => {
    handleRefresh()
  })

  useEffect(() => {
    if (selectedCategory) {
      fetchFolders(selectedCategory)
    } else {
      setFolders([])
      setSelectedFolder('')
    }
  }, [selectedCategory])

  const fetchCategories = async () => {
    try {
      const data = await categoryApi.getAll()
      setCategories(data)
    } catch (error) {
      console.error('获取分区失败:', error)
    }
  }

  const fetchFolders = async (categoryId: string) => {
    try {
      const data = await folderApi.getAll({ categoryId })
      setFolders(data)
    } catch (error) {
      console.error('获取文件夹失败:', error)
    }
  }

  const fetchStats = async () => {
    try {
      const data = await cardApi.getStats()
      setStats(data)
    } catch (error) {
      console.error('获取统计失败:', error)
    }
  }

  const fetchCards = useCallback(async (pageNum = 1, refresh = false) => {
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

      if (selectedCategory) params.categoryId = selectedCategory
      if (selectedFolder) params.folderId = selectedFolder
      if (searchText) params.search = searchText

      const result = await cardApi.getAll(params)
      
      if (pageNum === 1) {
        setCards(result.data)
      } else {
        setCards(prev => [...prev, ...result.data])
      }
      
      setHasMore(result.data.length >= 20)
      setPage(pageNum)
    } catch (error) {
      console.error('获取卡片失败:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [selectedCategory, selectedFolder, searchText])

  useEffect(() => {
    fetchCards(1)
  }, [selectedCategory, selectedFolder])

  const handleRefresh = () => {
    fetchCards(1, true)
    fetchStats()
  }

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchCards(page + 1)
    }
  }

  const handleSearch = () => {
    fetchCards(1)
  }

  const navigateToReview = () => {
    Taro.navigateTo({ url: '/pages/card-review/index' })
  }

  const navigateToCreate = () => {
    Taro.navigateTo({ url: '/pages/card-create/index' })
  }

  const handleCardClick = (cardId: string) => {
    Taro.navigateTo({ url: `/pages/card-edit/index?id=${cardId}` })
  }

  const categoryOptions = ['全部分区', ...categories.map(c => c.name)]
  const folderOptions = ['全部文件夹', ...folders.map(f => f.name)]

  return (
    <View className='cards-page'>
      {/* 统计卡片 */}
      <View className='stats-banner'>
        <View className='stat-item'>
          <Text className='stat-value'>{stats.total}</Text>
          <Text className='stat-label'>总卡片</Text>
        </View>
        <View className='stat-item highlight'>
          <Text className='stat-value'>{stats.dueToday}</Text>
          <Text className='stat-label'>待复习</Text>
        </View>
        <View className='stat-item'>
          <Text className='stat-value'>{stats.reviewed}</Text>
          <Text className='stat-label'>已复习</Text>
        </View>
        <View className='stat-item'>
          <Text className='stat-value'>{stats.mastered}</Text>
          <Text className='stat-label'>已掌握</Text>
        </View>
      </View>

      {/* 开始复习按钮 */}
      {stats.dueToday > 0 && (
        <View className='review-btn-container'>
          <View className='review-btn' onClick={navigateToReview}>
            <Text className='btn-icon'>📖</Text>
            <Text className='btn-text'>开始复习 ({stats.dueToday})</Text>
          </View>
        </View>
      )}

      {/* 筛选区域 */}
      <View className='filter-section'>
        <View className='search-bar'>
          <Text className='search-icon'>🔍</Text>
          <Input
            className='search-input'
            placeholder='搜索卡片...'
            value={searchText}
            onInput={(e) => setSearchText(e.detail.value)}
            onConfirm={handleSearch}
          />
        </View>
        <View className='filters'>
          <Picker
            mode='selector'
            range={categoryOptions}
            onChange={(e) => {
              const index = e.detail.value as number
              setSelectedCategory(index === 0 ? '' : categories[index - 1]?.id || '')
            }}
          >
            <View className='filter-btn'>
              <Text>{selectedCategory ? categories.find(c => c.id === selectedCategory)?.name : '全部分区'}</Text>
              <Text className='arrow'>▼</Text>
            </View>
          </Picker>
          {folders.length > 0 && (
            <Picker
              mode='selector'
              range={folderOptions}
              onChange={(e) => {
                const index = e.detail.value as number
                setSelectedFolder(index === 0 ? '' : folders[index - 1]?.id || '')
              }}
            >
              <View className='filter-btn'>
                <Text>{selectedFolder ? folders.find(f => f.id === selectedFolder)?.name : '全部文件夹'}</Text>
                <Text className='arrow'>▼</Text>
              </View>
            </Picker>
          )}
        </View>
      </View>

      {/* 卡片列表 */}
      <ScrollView
        scrollY
        className='cards-list'
        refresherEnabled
        refresherTriggered={refreshing}
        onRefresherRefresh={handleRefresh}
        onScrollToLower={handleLoadMore}
      >
        {loading && cards.length === 0 ? (
          <View className='loading'>
            <Text>加载中...</Text>
          </View>
        ) : cards.length === 0 ? (
          <View className='empty-state'>
            <Text className='empty-icon'>🎴</Text>
            <Text className='empty-text'>暂无卡片</Text>
            <Text className='empty-hint'>从笔记中生成知识卡片</Text>
            <View className='empty-btn' onClick={navigateToCreate}>
              <Text>➕ 新建卡片</Text>
            </View>
          </View>
        ) : (
          <>
            {cards.map((card) => (
              <View key={card.id} className='card-item' onClick={() => handleCardClick(card.id)}>
                <View className='card-front'>
                  <Text className='card-label'>问题</Text>
                  <Text className='card-text'>{card.front}</Text>
                </View>
                <View className='card-back'>
                  <Text className='card-label'>答案</Text>
                  <Text className='card-text'>{card.back}</Text>
                </View>
                <View className='card-footer'>
                  {card.category && (
                    <View className='category-tag' style={{ borderColor: card.category.color }}>
                      <View className='tag-dot' style={{ backgroundColor: card.category.color }} />
                      <Text>{card.category.name}</Text>
                    </View>
                  )}
                  <View className='footer-right'>
                    <Text className='review-info'>
                      {card.nextReviewAt 
                        ? `下次: ${new Date(card.nextReviewAt).toLocaleDateString('zh-CN')}` 
                        : '未复习'}
                    </Text>
                    <Text className='edit-hint'>点击编辑</Text>
                  </View>
                </View>
              </View>
            ))}
            {loading && <View className='loading-more'><Text>加载中...</Text></View>}
            {!hasMore && cards.length > 0 && <View className='no-more'><Text>没有更多了</Text></View>}
          </>
        )}
        <View className='safe-area-bottom' />
      </ScrollView>

      {/* 新建按钮 */}
      <View className='fab' onClick={navigateToCreate}>
        <Text>+</Text>
      </View>
    </View>
  )
}
