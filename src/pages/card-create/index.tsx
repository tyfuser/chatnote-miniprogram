/**
 * 创建知识卡片页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useState, useEffect } from 'react'
import { View, Text, Textarea, Picker, Button } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { cardApi, categoryApi, folderApi } from '../../services/api'
import type { Category, CardFolder } from '../../types'
import './index.scss'

export default function CardCreate() {
  const router = useRouter()
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [folders, setFolders] = useState<CardFolder[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState(router.params.categoryId || '')
  const [selectedFolderId, setSelectedFolderId] = useState(router.params.folderId || '')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (selectedCategoryId) {
      fetchFolders()
    } else {
      setFolders([])
      setSelectedFolderId('')
    }
  }, [selectedCategoryId])

  const fetchData = async () => {
    try {
      const data = await categoryApi.getAll()
      setCategories(data)
      
      if (router.params.categoryId) {
        setSelectedCategoryId(router.params.categoryId)
      }
    } catch (error) {
      console.error('获取分区失败:', error)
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
    } else {
      setSelectedCategoryId(categories[index - 1]?.id || '')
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
      await cardApi.create({
        front: front.trim(),
        back: back.trim(),
        categoryId: selectedCategoryId || undefined,
        folderId: selectedFolderId || undefined,
      })

      Taro.showToast({ title: '创建成功', icon: 'success' })
      
      setTimeout(() => {
        Taro.navigateBack()
      }, 1000)
    } catch (error) {
      Taro.showToast({ title: '创建失败', icon: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  const categoryOptions = ['不选择分区', ...categories.map(c => c.name)]
  const folderOptions = ['不选择文件夹', ...folders.map(f => f.name)]

  if (loading) {
    return (
      <View className='card-create-page'>
        <View className='loading'>
          <Text>加载中...</Text>
        </View>
      </View>
    )
  }

  return (
    <View className='card-create-page'>
      <View className='content'>
        {/* 正面 */}
        <View className='form-section'>
          <Text className='form-label'>正面（问题）*</Text>
          <Textarea
            className='form-textarea'
            value={front}
            onInput={(e) => setFront(e.detail.value)}
            placeholder='输入卡片正面内容，通常是问题或概念...'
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
            placeholder='输入卡片背面内容，通常是答案或解释...'
            maxlength={2000}
          />
        </View>

        {/* 分区选择 */}
        <View className='form-section'>
          <Text className='form-label'>分区（可选）</Text>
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
            <Text className='form-label'>文件夹（可选）</Text>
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

        {/* 提示 */}
        <View className='tips'>
          <Text className='tips-title'>💡 创建卡片的技巧</Text>
          <Text className='tips-item'>• 正面写问题，背面写答案</Text>
          <Text className='tips-item'>• 保持卡片内容简洁，一张卡片一个知识点</Text>
          <Text className='tips-item'>• 使用自己的语言描述，便于记忆</Text>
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
          创建卡片
        </Button>
      </View>
    </View>
  )
}
