/**
 * 分区管理页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useState, useEffect } from 'react'
import { View, Text, ScrollView, Input, Button } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { categoryApi } from '../../services/api'
import type { Category } from '../../types'
import './index.scss'

// 预设颜色
const PRESET_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16',
  '#6366F1', '#14B8A6', '#F97316', '#A855F7',
]

// 预设图标
const PRESET_ICONS = [
  '📚', '💼', '🎯', '💡', '🔬', '🎨', '💻', '📱',
  '🏠', '✈️', '🎵', '🎬', '📝', '⭐', '🔥', '💎',
]

export default function CategoryManage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  
  // 新建/编辑弹窗
  const [showModal, setShowModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [categoryName, setCategoryName] = useState('')
  const [categoryColor, setCategoryColor] = useState(PRESET_COLORS[0])
  const [categoryIcon, setCategoryIcon] = useState(PRESET_ICONS[0])
  const [categoryDesc, setCategoryDesc] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchCategories()
  }, [])

  useDidShow(() => {
    fetchCategories()
  })

  const fetchCategories = async () => {
    try {
      const data = await categoryApi.getAll()
      setCategories(data)
    } catch (error) {
      console.error('获取分区失败:', error)
      Taro.showToast({ title: '获取失败', icon: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingCategory(null)
    setCategoryName('')
    setCategoryColor(PRESET_COLORS[0])
    setCategoryIcon(PRESET_ICONS[0])
    setCategoryDesc('')
    setShowModal(true)
  }

  const handleEdit = (category: Category) => {
    setEditingCategory(category)
    setCategoryName(category.name)
    setCategoryColor(category.color)
    setCategoryIcon(category.icon || PRESET_ICONS[0])
    setCategoryDesc(category.description || '')
    setShowModal(true)
  }

  const handleSubmit = async () => {
    if (!categoryName.trim()) {
      Taro.showToast({ title: '请输入分区名称', icon: 'none' })
      return
    }

    setSubmitting(true)
    try {
      if (editingCategory) {
        await categoryApi.update(editingCategory.id, {
          name: categoryName.trim(),
          color: categoryColor,
          icon: categoryIcon,
          description: categoryDesc.trim() || undefined,
        })
        Taro.showToast({ title: '更新成功', icon: 'success' })
      } else {
        await categoryApi.create({
          name: categoryName.trim(),
          color: categoryColor,
          icon: categoryIcon,
          description: categoryDesc.trim() || undefined,
        })
        Taro.showToast({ title: '创建成功', icon: 'success' })
      }
      
      setShowModal(false)
      fetchCategories()
    } catch (error) {
      Taro.showToast({ title: editingCategory ? '更新失败' : '创建失败', icon: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = (category: Category) => {
    const hasContent = (category._count?.conversations || 0) > 0 || (category._count?.cards || 0) > 0
    
    Taro.showModal({
      title: '删除确认',
      content: hasContent 
        ? `分区"${category.name}"下有 ${category._count?.conversations || 0} 篇笔记和 ${category._count?.cards || 0} 张卡片，删除后这些内容将变为未分类，确定删除吗？`
        : `确定要删除分区"${category.name}"吗？`,
      confirmColor: '#E74C3C',
      success: async (res) => {
        if (res.confirm) {
          try {
            await categoryApi.delete(category.id)
            Taro.showToast({ title: '删除成功', icon: 'success' })
            fetchCategories()
          } catch (error) {
            Taro.showToast({ title: '删除失败', icon: 'error' })
          }
        }
      }
    })
  }

  const handleManageFolders = (category: Category) => {
    Taro.navigateTo({ url: `/pages/folder-manage/index?categoryId=${category.id}` })
  }

  if (loading) {
    return (
      <View className='category-manage-page'>
        <View className='loading'>
          <Text>加载中...</Text>
        </View>
      </View>
    )
  }

  return (
    <View className='category-manage-page'>
      {/* 头部 */}
      <View className='header'>
        <Text className='title'>分区管理</Text>
        <Text className='count'>{categories.length} 个分区</Text>
      </View>

      {/* 分区列表 */}
      <ScrollView scrollY className='categories-list'>
        {categories.length === 0 ? (
          <View className='empty-state'>
            <Text className='empty-icon'>📂</Text>
            <Text className='empty-text'>暂无分区</Text>
            <Text className='empty-hint'>创建分区来整理你的笔记和卡片</Text>
          </View>
        ) : (
          categories.map((category) => (
            <View key={category.id} className='category-card'>
              <View className='category-main' onClick={() => handleEdit(category)}>
                <View 
                  className='category-icon'
                  style={{ backgroundColor: category.color + '20' }}
                >
                  <Text>{category.icon || '📁'}</Text>
                </View>
                <View className='category-info'>
                  <View className='category-name-row'>
                    <View 
                      className='color-dot'
                      style={{ backgroundColor: category.color }}
                    />
                    <Text className='category-name'>{category.name}</Text>
                  </View>
                  <Text className='category-meta'>
                    {category._count?.conversations || 0} 笔记 · {category._count?.cards || 0} 卡片
                  </Text>
                </View>
                <Text className='arrow'>›</Text>
              </View>
              <View className='category-actions'>
                <View className='action-btn' onClick={() => handleManageFolders(category)}>
                  <Text>📁 文件夹</Text>
                </View>
                <View className='action-btn' onClick={() => handleEdit(category)}>
                  <Text>✏️ 编辑</Text>
                </View>
                <View className='action-btn danger' onClick={() => handleDelete(category)}>
                  <Text>🗑️ 删除</Text>
                </View>
              </View>
            </View>
          ))
        )}
        <View className='safe-area-bottom' />
      </ScrollView>

      {/* 新建按钮 */}
      <View className='fab' onClick={handleCreate}>
        <Text>+</Text>
      </View>

      {/* 新建/编辑弹窗 */}
      {showModal && (
        <View className='modal'>
          <View className='modal-mask' onClick={() => setShowModal(false)} />
          <View className='modal-content'>
            <View className='modal-header'>
              <Text className='modal-title'>
                {editingCategory ? '编辑分区' : '新建分区'}
              </Text>
              <Text className='modal-close' onClick={() => setShowModal(false)}>✕</Text>
            </View>

            <ScrollView scrollY className='modal-body'>
              <View className='form-item'>
                <Text className='form-label'>名称 *</Text>
                <Input
                  className='form-input'
                  value={categoryName}
                  onInput={(e) => setCategoryName(e.detail.value)}
                  placeholder='输入分区名称'
                  maxlength={20}
                />
              </View>

              <View className='form-item'>
                <Text className='form-label'>颜色</Text>
                <View className='color-grid'>
                  {PRESET_COLORS.map((color) => (
                    <View
                      key={color}
                      className={`color-item ${categoryColor === color ? 'active' : ''}`}
                      style={{ backgroundColor: color }}
                      onClick={() => setCategoryColor(color)}
                    >
                      {categoryColor === color && <Text className='check'>✓</Text>}
                    </View>
                  ))}
                </View>
              </View>

              <View className='form-item'>
                <Text className='form-label'>图标</Text>
                <View className='icon-grid'>
                  {PRESET_ICONS.map((icon) => (
                    <View
                      key={icon}
                      className={`icon-item ${categoryIcon === icon ? 'active' : ''}`}
                      onClick={() => setCategoryIcon(icon)}
                    >
                      <Text>{icon}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View className='form-item'>
                <Text className='form-label'>描述（可选）</Text>
                <Input
                  className='form-input'
                  value={categoryDesc}
                  onInput={(e) => setCategoryDesc(e.detail.value)}
                  placeholder='输入分区描述'
                  maxlength={50}
                />
              </View>
            </ScrollView>

            <View className='modal-footer'>
              <Button 
                className='cancel-btn'
                onClick={() => setShowModal(false)}
              >
                取消
              </Button>
              <Button
                className='submit-btn'
                onClick={handleSubmit}
                loading={submitting}
                disabled={submitting}
              >
                {editingCategory ? '保存' : '创建'}
              </Button>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}
