/**
 * 编辑知识卡片页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useState, useEffect } from 'react'
import { View, Text, Textarea, Picker, Button } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { cardApi, categoryApi, folderApi } from '../../services/api'
import type { KnowledgeCard, Category, CardFolder } from '../../types'
import './index.scss'

export default function CardEdit() {
  const router = useRouter()
  const cardId = router.params.id
  const [card, setCard] = useState<KnowledgeCard | null>(null)
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [folders, setFolders] = useState<CardFolder[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [selectedFolderId, setSelectedFolderId] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (cardId) {
      fetchData()
    }
  }, [cardId])

  useEffect(() => {
    if (selectedCategoryId) {
      fetchFolders()
    } else {
      setFolders([])
    }
  }, [selectedCategoryId])

  const fetchData = async () => {
    try {
      const [cardData, categoriesData] = await Promise.all([
        cardApi.getOne(cardId!),
        categoryApi.getAll(),
      ])
      
      setCard(cardData)
      setFront(cardData.front)
      setBack(cardData.back)
      setSelectedCategoryId(cardData.categoryId || '')
      setSelectedFolderId(cardData.folderId || '')
      setCategories(categoriesData)
    } catch (error) {
      console.error('获取卡片失败:', error)
      Taro.showToast({ title: '获取失败', icon: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const fetchFolders = async () => {
    try {
      const data = await folderApi.getAll({ categoryId: selectedCategoryId })
      setFolders(data)
    } catch (error) {
      console.error('获取文件夹失败:', error)
    }
  }

  const handleCategoryChange = (e: { detail: { value: number } }) => {
    const index = e.detail.value
    if (index === 0) {
      setSelectedCategoryId('')
      setSelectedFolderId('')
    } else {
      setSelectedCategoryId(categories[index - 1]?.id || '')
      setSelectedFolderId('')
    }
  }

  const handleFolderChange = (e: { detail: { value: number } }) => {
    const index = e.detail.value
    if (index === 0) {
      setSelectedFolderId('')
    } else {
      setSelectedFolderId(folders[index - 1]?.id || '')
    }
  }

  const handleSubmit = async () => {
    if (!front.trim()) {
      Taro.showToast({ title: '请输入正面内容', icon: 'none' })
      return
    }
    if (!back.trim()) {
      Taro.showToast({ title: '请输入背面内容', icon: 'none' })
      return
    }

    setSubmitting(true)
    try {
      await cardApi.update(cardId!, {
        front: front.trim(),
        back: back.trim(),
        categoryId: selectedCategoryId || null,
        folderId: selectedFolderId || null,
      })

      Taro.showToast({ title: '保存成功', icon: 'success' })
      
      setTimeout(() => {
        Taro.navigateBack()
      }, 1000)
    } catch (error) {
      Taro.showToast({ title: '保存失败', icon: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = () => {
    Taro.showModal({
      title: '删除确认',
      content: '确定要删除这张卡片吗？',
      confirmColor: '#E74C3C',
      success: async (res) => {
        if (res.confirm) {
          try {
            await cardApi.delete(cardId!)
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

  const categoryOptions = ['不选择分区', ...categories.map(c => c.name)]
  const folderOptions = ['不选择文件夹', ...folders.map(f => f.name)]

  if (loading) {
    return (
      <View className='card-edit-page'>
        <View className='loading'>
          <Text>加载中...</Text>
        </View>
      </View>
    )
  }

  if (!card) {
    return (
      <View className='card-edit-page'>
        <View className='error'>
          <Text>卡片不存在</Text>
        </View>
      </View>
    )
  }

  return (
    <View className='card-edit-page'>
      <View className='content'>
        {/* 正面 */}
        <View className='form-section'>
          <Text className='form-label'>正面（问题）*</Text>
          <Textarea
            className='form-textarea'
            value={front}
            onInput={(e) => setFront(e.detail.value)}
            placeholder='输入卡片正面内容...'
            maxlength={1000}
          />
        </View>

        {/* 背面 */}
        <View className='form-section'>
          <Text className='form-label'>背面（答案）*</Text>
          <Textarea
            className='form-textarea'
            value={back}
            onInput={(e) => setBack(e.detail.value)}
            placeholder='输入卡片背面内容...'
            maxlength={2000}
          />
        </View>

        {/* 分区选择 */}
        <View className='form-section'>
          <Text className='form-label'>分区</Text>
          <Picker
            mode='selector'
            range={categoryOptions}
            value={selectedCategoryId ? categories.findIndex(c => c.id === selectedCategoryId) + 1 : 0}
            onChange={handleCategoryChange}
          >
            <View className='form-picker'>
              <Text>
                {selectedCategoryId 
                  ? categories.find(c => c.id === selectedCategoryId)?.name 
                  : '选择分区'}
              </Text>
              <Text className='arrow'>▼</Text>
            </View>
          </Picker>
        </View>

        {/* 文件夹选择 */}
        {selectedCategoryId && folders.length > 0 && (
          <View className='form-section'>
            <Text className='form-label'>文件夹</Text>
            <Picker
              mode='selector'
              range={folderOptions}
              value={selectedFolderId ? folders.findIndex(f => f.id === selectedFolderId) + 1 : 0}
              onChange={handleFolderChange}
            >
              <View className='form-picker'>
                <Text>
                  {selectedFolderId 
                    ? folders.find(f => f.id === selectedFolderId)?.name 
                    : '选择文件夹'}
                </Text>
                <Text className='arrow'>▼</Text>
              </View>
            </Picker>
          </View>
        )}

        {/* 复习信息 */}
        <View className='review-info'>
          <Text className='info-title'>📊 复习统计</Text>
          <View className='info-grid'>
            <View className='info-item'>
              <Text className='info-value'>{card.reviewCount || 0}</Text>
              <Text className='info-label'>复习次数</Text>
            </View>
            <View className='info-item'>
              <Text className='info-value'>{card.interval || 0}</Text>
              <Text className='info-label'>间隔天数</Text>
            </View>
            <View className='info-item'>
              <Text className='info-value'>{(card.easeFactor || 2.5).toFixed(1)}</Text>
              <Text className='info-label'>难度系数</Text>
            </View>
          </View>
        </View>

        {/* 删除按钮 */}
        <View className='delete-section'>
          <View className='delete-btn' onClick={handleDelete}>
            <Text>🗑️ 删除卡片</Text>
          </View>
        </View>
      </View>

      {/* 底部按钮 */}
      <View className='footer'>
        <Button
          className='submit-btn'
          onClick={handleSubmit}
          loading={submitting}
          disabled={submitting}
        >
          保存修改
        </Button>
      </View>
    </View>
  )
}
