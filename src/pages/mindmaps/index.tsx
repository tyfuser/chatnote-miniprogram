/**
 * 思维导图笔记列表页面
 * 与 Web 端 GeneratedNotes 页面保持一致
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState, useCallback } from 'react'
import { View, Text, ScrollView, Picker } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { generatedNoteApi, categoryApi } from '../../services/api'
import type { GeneratedNote, Category } from '../../types'
import './index.scss'

export default function Mindmaps() {
  const [notes, setNotes] = useState<GeneratedNote[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  const [selectedCategory, setSelectedCategory] = useState('')

  useEffect(() => {
    fetchCategories()
  }, [])

  useDidShow(() => {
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

  const fetchNotes = useCallback(async (pageNum = 1, refresh = false) => {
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

      const result = await generatedNoteApi.getAll(params)
      
      if (pageNum === 1) {
        setNotes(result.data)
      } else {
        setNotes(prev => [...prev, ...result.data])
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
  }, [selectedCategory])

  useEffect(() => {
    fetchNotes(1)
  }, [selectedCategory, fetchNotes])

  const handleRefresh = () => {
    fetchNotes(1, true)
  }

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchNotes(page + 1)
    }
  }

  const handleCategoryChange = (e: { detail: { value: number } }) => {
    const index = e.detail.value
    if (index === 0) {
      setSelectedCategory('')
    } else {
      setSelectedCategory(categories[index - 1]?.id || '')
    }
  }

  const handleGenerate = () => {
    Taro.navigateTo({ url: '/pages/mindmap-generate/index' })
  }

  const handleViewNote = (note: GeneratedNote) => {
    Taro.navigateTo({ url: `/pages/mindmap-detail/index?id=${note.id}` })
  }

  const handleDelete = (e: { stopPropagation: () => void }, noteId: string) => {
    e.stopPropagation()
    Taro.showModal({
      title: '删除确认',
      content: '确定要删除这份笔记吗？',
      confirmColor: '#E74C3C',
      success: async (res) => {
        if (res.confirm) {
          try {
            await generatedNoteApi.delete(noteId)
            Taro.showToast({ title: '删除成功', icon: 'success' })
            fetchNotes(1, true)
          } catch (error) {
            Taro.showToast({ title: '删除失败', icon: 'error' })
          }
        }
      }
    })
  }

  const handleExport = (e: { stopPropagation: () => void }, note: GeneratedNote) => {
    e.stopPropagation()
    // 小程序复制到剪贴板
    const content = `# ${note.categoryName || '思维导图'}

> 生成时间：${new Date(note.createdAt).toLocaleString('zh-CN')}
> 包含对话：${note.conversationCount || 0} 个
> AI 模型：${note.model || '-'}

---

${note.markdown}`

    Taro.setClipboardData({
      data: content,
      success: () => {
        Taro.showToast({ title: '已复制到剪贴板', icon: 'success' })
      }
    })
  }

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr)
    return `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`
  }

  const categoryOptions = ['全部分区', ...categories.map(c => c.name)]

  return (
    <View className='mindmaps-page'>
      {/* 头部 */}
      <View className='header'>
        <View className='header-text'>
          <Text className='title'>思维导图笔记</Text>
          <Text className='subtitle'>AI 生成的结构化知识笔记</Text>
        </View>
        <View className='generate-btn' onClick={handleGenerate}>
          <Text className='btn-icon'>✨</Text>
          <Text className='btn-text'>生成</Text>
        </View>
      </View>

      {/* 分区筛选 */}
      <View className='filter-section'>
        <Text className='filter-label'>📁 按分区筛选：</Text>
        <Picker
          mode='selector'
          range={categoryOptions}
          onChange={handleCategoryChange}
        >
          <View className='filter-picker'>
            <Text>{selectedCategory ? categories.find(c => c.id === selectedCategory)?.name : '全部'}</Text>
            <Text className='arrow'>▼</Text>
          </View>
        </Picker>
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
        {loading && notes.length === 0 ? (
          <View className='loading'>
            <Text>加载中...</Text>
          </View>
        ) : notes.length === 0 ? (
          <View className='empty-state'>
            <Text className='empty-icon'>📝</Text>
            <Text className='empty-text'>暂无笔记</Text>
            <Text className='empty-hint'>选择一个分区，让 AI 为你生成结构化的思维导图笔记</Text>
            <View className='empty-btn' onClick={handleGenerate}>
              <Text>✨ 生成笔记</Text>
            </View>
          </View>
        ) : (
          <>
            {notes.map((note) => (
              <View 
                key={note.id} 
                className='note-card'
                onClick={() => handleViewNote(note)}
              >
                {/* 卡片头部 */}
                <View className='note-header'>
                  <View className='note-info'>
                    <View 
                      className='category-dot'
                      style={{ backgroundColor: note.category?.color || '#888' }}
                    />
                    <Text className='category-name'>{note.categoryName || '未分类'}</Text>
                    <Text className='note-meta'>
                      {note.conversationCount || 0} 篇对话 · {note.model || '-'}
                    </Text>
                  </View>
                  <Text className='note-time'>{formatDate(note.createdAt)}</Text>
                </View>

                {/* 预览内容 */}
                <View className='note-preview'>
                  <Text className='preview-text'>
                    {note.markdown?.slice(0, 150) || '暂无内容'}...
                  </Text>
                </View>

                {/* 操作按钮 */}
                <View className='note-actions'>
                  <View className='action-btn' onClick={(e) => handleExport(e, note)}>
                    <Text>📋 复制</Text>
                  </View>
                  <View className='action-btn danger' onClick={(e) => handleDelete(e, note.id)}>
                    <Text>🗑️ 删除</Text>
                  </View>
                  <View className='view-btn'>
                    <Text>查看详情 →</Text>
                  </View>
                </View>
              </View>
            ))}
            {loading && <View className='loading-more'><Text>加载中...</Text></View>}
            {!hasMore && notes.length > 0 && <View className='no-more'><Text>没有更多了</Text></View>}
          </>
        )}
        <View className='safe-area-bottom' />
      </ScrollView>
    </View>
  )
}
