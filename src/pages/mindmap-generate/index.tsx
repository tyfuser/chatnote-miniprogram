/**
 * 生成思维导图笔记页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState } from 'react'
import { View, Text, Picker, Button } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { categoryApi, generatedNoteApi, settingsApi } from '../../services/api'
import type { Category } from '../../types'
import './index.scss'

export default function MindmapGenerate() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategory, setSelectedCategory] = useState(router.params.categoryId || '')
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [aiProvider, setAiProvider] = useState('')
  const [aiModel, setAiModel] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [categoriesData, aiSettings] = await Promise.all([
        categoryApi.getAll(),
        settingsApi.getAISettings().catch(() => null),
      ])
      setCategories(categoriesData)
      
      if (aiSettings) {
        setAiProvider(aiSettings.provider || '')
        // selectedModel 可能不存在
      }
      
      // 如果没有选择分区，默认选择第一个
      if (!selectedCategory && categoriesData.length > 0) {
        setSelectedCategory(categoriesData[0].id)
      }
    } catch (error) {
      console.error('获取数据失败:', error)
      Taro.showToast({ title: '获取分区失败', icon: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const handleCategoryChange = (e: { detail: { value: number } }) => {
    setSelectedCategory(categories[e.detail.value]?.id || '')
  }

  const handleGenerate = async () => {
    if (!selectedCategory) {
      Taro.showToast({ title: '请选择分区', icon: 'none' })
      return
    }

    setGenerating(true)
    Taro.showLoading({ title: '生成中...', mask: true })

    try {
      const result = await generatedNoteApi.generate(selectedCategory, {
        provider: aiProvider || undefined,
        model: aiModel || undefined,
      })

      Taro.hideLoading()
      Taro.showToast({ title: '生成成功', icon: 'success' })

      // 跳转到详情页
      setTimeout(() => {
        Taro.redirectTo({ url: `/pages/mindmap-detail/index?id=${result.id}` })
      }, 1000)
    } catch (error: unknown) {
      Taro.hideLoading()
      const errorMessage = error instanceof Error ? error.message : '生成失败'
      Taro.showToast({ title: errorMessage, icon: 'error' })
    } finally {
      setGenerating(false)
    }
  }

  const selectedCategoryData = categories.find(c => c.id === selectedCategory)

  if (loading) {
    return (
      <View className='generate-page'>
        <View className='loading'>
          <Text>加载中...</Text>
        </View>
      </View>
    )
  }

  return (
    <View className='generate-page'>
      <View className='content'>
        {/* 说明 */}
        <View className='info-card'>
          <Text className='info-icon'>✨</Text>
          <Text className='info-title'>AI 生成思维导图笔记</Text>
          <Text className='info-desc'>
            选择一个分区，AI 将分析该分区下的所有对话，生成结构化的知识笔记
          </Text>
        </View>

        {/* 选择分区 */}
        <View className='form-section'>
          <Text className='form-label'>选择分区</Text>
          <Picker
            mode='selector'
            range={categories.map(c => c.name)}
            value={categories.findIndex(c => c.id === selectedCategory)}
            onChange={handleCategoryChange}
          >
            <View className='category-picker'>
              {selectedCategoryData ? (
                <View className='selected-category'>
                  <View 
                    className='category-dot'
                    style={{ backgroundColor: selectedCategoryData.color }}
                  />
                  <Text className='category-name'>{selectedCategoryData.name}</Text>
                  <Text className='category-count'>
                    {selectedCategoryData._count?.conversations || 0} 篇对话
                  </Text>
                </View>
              ) : (
                <Text className='placeholder'>请选择分区</Text>
              )}
              <Text className='arrow'>▼</Text>
            </View>
          </Picker>
        </View>

        {/* 分区列表快捷选择 */}
        {categories.length > 0 && (
          <View className='categories-quick'>
            <Text className='quick-label'>快捷选择：</Text>
            <View className='categories-list'>
              {categories.map((cat) => (
                <View
                  key={cat.id}
                  className={`category-tag ${selectedCategory === cat.id ? 'active' : ''}`}
                  style={selectedCategory === cat.id ? { 
                    backgroundColor: cat.color + '20',
                    borderColor: cat.color,
                  } : undefined}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  <View 
                    className='tag-dot'
                    style={{ backgroundColor: cat.color }}
                  />
                  <Text style={selectedCategory === cat.id ? { color: cat.color } : undefined}>
                    {cat.name}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* 提示 */}
        <View className='tips'>
          <Text className='tips-title'>💡 提示</Text>
          <Text className='tips-item'>• 分区下的对话越多，生成的笔记越丰富</Text>
          <Text className='tips-item'>• 生成过程可能需要 30 秒到 2 分钟</Text>
          <Text className='tips-item'>• 需要配置 AI API 密钥才能使用</Text>
        </View>
      </View>

      {/* 生成按钮 */}
      <View className='footer'>
        <Button
          className='generate-btn'
          onClick={handleGenerate}
          loading={generating}
          disabled={generating || !selectedCategory || categories.length === 0}
        >
          {generating ? '生成中...' : '✨ 开始生成'}
        </Button>
      </View>
    </View>
  )
}
