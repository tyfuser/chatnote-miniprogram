/**
 * 思维导图详情页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState } from 'react'
import { View, Text, ScrollView, RichText } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { generatedNoteApi } from '../../services/api'
import type { GeneratedNote } from '../../types'
import './index.scss'

export default function MindmapDetail() {
  const router = useRouter()
  const noteId = router.params.id
  const [note, setNote] = useState<GeneratedNote | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (noteId) {
      fetchNote()
    }
  }, [noteId])

  const fetchNote = async () => {
    try {
      const data = await generatedNoteApi.getOne(noteId!)
      setNote(data)
    } catch (error) {
      console.error('获取笔记失败:', error)
      Taro.showToast({ title: '获取失败', icon: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const handleExport = () => {
    if (!note) return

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

  const handleDelete = () => {
    if (!note) return

    Taro.showModal({
      title: '删除确认',
      content: '确定要删除这份笔记吗？',
      confirmColor: '#E74C3C',
      success: async (res) => {
        if (res.confirm) {
          try {
            await generatedNoteApi.delete(note.id)
            Taro.showToast({ title: '删除成功', icon: 'success' })
            setTimeout(() => {
              Taro.navigateBack()
            }, 1000)
          } catch (error) {
            Taro.showToast({ title: '删除失败', icon: 'error' })
          }
        }
      }
    })
  }

  // 简单的 Markdown 转 HTML 渲染
  const renderMarkdown = (markdown: string): string => {
    if (!markdown) return ''
    
    let html = markdown
      // 标题
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      // 粗体
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      // 斜体
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      // 列表
      .replace(/^\- (.*$)/gim, '<li>$1</li>')
      .replace(/^\* (.*$)/gim, '<li>$1</li>')
      .replace(/^\d+\. (.*$)/gim, '<li>$1</li>')
      // 代码块
      .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
      // 行内代码
      .replace(/`(.*?)`/g, '<code>$1</code>')
      // 分隔线
      .replace(/^---$/gim, '<hr/>')
      // 换行
      .replace(/\n/g, '<br/>')

    return html
  }

  if (loading) {
    return (
      <View className='detail-page'>
        <View className='loading'>
          <Text>加载中...</Text>
        </View>
      </View>
    )
  }

  if (!note) {
    return (
      <View className='detail-page'>
        <View className='error'>
          <Text className='error-icon'>😕</Text>
          <Text className='error-text'>笔记不存在</Text>
        </View>
      </View>
    )
  }

  return (
    <View className='detail-page'>
      {/* 头部信息 */}
      <View className='header'>
        <View className='header-main'>
          <View 
            className='category-dot'
            style={{ backgroundColor: note.category?.color || '#888' }}
          />
          <Text className='category-name'>{note.categoryName || '未分类'}</Text>
        </View>
        <View className='header-meta'>
          <Text>{note.conversationCount || 0} 篇对话</Text>
          <Text className='dot'>·</Text>
          <Text>{note.model || '-'}</Text>
          <Text className='dot'>·</Text>
          <Text>{new Date(note.createdAt).toLocaleString('zh-CN')}</Text>
        </View>
      </View>

      {/* 内容区域 */}
      <ScrollView scrollY className='content'>
        <RichText 
          className='markdown-content'
          nodes={renderMarkdown(note.markdown || '')}
        />
        <View className='safe-area-bottom' />
      </ScrollView>

      {/* 底部操作 */}
      <View className='footer'>
        <View className='action-btn' onClick={handleExport}>
          <Text className='action-icon'>📋</Text>
          <Text>复制</Text>
        </View>
        <View className='action-btn danger' onClick={handleDelete}>
          <Text className='action-icon'>🗑️</Text>
          <Text>删除</Text>
        </View>
      </View>
    </View>
  )
}
