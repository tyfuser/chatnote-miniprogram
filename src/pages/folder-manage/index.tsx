/**
 * 文件夹管理页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useState, useEffect } from 'react'
import { View, Text, ScrollView, Input, Button } from '@tarojs/components'
import Taro, { useRouter, useDidShow } from '@tarojs/taro'
import { folderApi, categoryApi } from '../../services/api'
import type { CardFolder, Category } from '../../types'
import './index.scss'

// 预设颜色
const PRESET_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16',
]

export default function FolderManage() {
  const router = useRouter()
  const categoryId = router.params.categoryId
  const [category, setCategory] = useState<Category | null>(null)
  const [folders, setFolders] = useState<CardFolder[]>([])
  const [loading, setLoading] = useState(true)
  
  // 新建/编辑弹窗
  const [showModal, setShowModal] = useState(false)
  const [editingFolder, setEditingFolder] = useState<CardFolder | null>(null)
  const [folderName, setFolderName] = useState('')
  const [folderColor, setFolderColor] = useState(PRESET_COLORS[0])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (categoryId) {
      fetchData()
    }
  }, [categoryId])

  useDidShow(() => {
    if (categoryId) {
      fetchFolders()
    }
  })

  const fetchData = async () => {
    try {
      const [categoryData, foldersData] = await Promise.all([
        categoryApi.getOne(categoryId!),
        folderApi.getAll({ categoryId: categoryId! }),
      ])
      setCategory(categoryData)
      setFolders(foldersData)
    } catch (error) {
      console.error('获取数据失败:', error)
      Taro.showToast({ title: '获取失败', icon: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const fetchFolders = async () => {
    try {
      const data = await folderApi.getAll({ categoryId: categoryId! })
      setFolders(data)
    } catch (error) {
      console.error('获取文件夹失败:', error)
    }
  }

  const handleCreate = () => {
    setEditingFolder(null)
    setFolderName('')
    setFolderColor(PRESET_COLORS[0])
    setShowModal(true)
  }

  const handleEdit = (folder: CardFolder) => {
    setEditingFolder(folder)
    setFolderName(folder.name)
    setFolderColor(folder.color || PRESET_COLORS[0])
    setShowModal(true)
  }

  const handleSubmit = async () => {
    if (!folderName.trim()) {
      Taro.showToast({ title: '请输入文件夹名称', icon: 'none' })
      return
    }

    setSubmitting(true)
    try {
      if (editingFolder) {
        await folderApi.update(editingFolder.id, {
          name: folderName.trim(),
          color: folderColor,
        })
        Taro.showToast({ title: '更新成功', icon: 'success' })
      } else {
        await folderApi.create({
          name: folderName.trim(),
          categoryId: categoryId!,
          color: folderColor,
        })
        Taro.showToast({ title: '创建成功', icon: 'success' })
      }
      
      setShowModal(false)
      fetchFolders()
    } catch (error) {
      Taro.showToast({ title: editingFolder ? '更新失败' : '创建失败', icon: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = (folder: CardFolder) => {
    Taro.showModal({
      title: '删除确认',
      content: `确定要删除文件夹"${folder.name}"吗？文件夹内的卡片不会被删除。`,
      confirmColor: '#E74C3C',
      success: async (res) => {
        if (res.confirm) {
          try {
            await folderApi.delete(folder.id)
            Taro.showToast({ title: '删除成功', icon: 'success' })
            fetchFolders()
          } catch (error) {
            Taro.showToast({ title: '删除失败', icon: 'error' })
          }
        }
      }
    })
  }

  const handleToggleStatus = async (folder: CardFolder) => {
    const statusMap = {
      normal: 'paused',
      paused: 'focused',
      focused: 'normal',
    } as const
    
    const newStatus = statusMap[folder.reviewStatus]
    
    try {
      await folderApi.update(folder.id, { reviewStatus: newStatus })
      fetchFolders()
      
      const statusText = {
        normal: '正常复习',
        paused: '暂停复习',
        focused: '重点复习',
      }
      Taro.showToast({ title: `已设为${statusText[newStatus]}`, icon: 'success' })
    } catch (error) {
      Taro.showToast({ title: '更新失败', icon: 'error' })
    }
  }

  if (loading) {
    return (
      <View className='folder-manage-page'>
        <View className='loading'>
          <Text>加载中...</Text>
        </View>
      </View>
    )
  }

  return (
    <View className='folder-manage-page'>
      {/* 头部 */}
      <View className='header'>
        <View className='category-info'>
          <View 
            className='category-dot'
            style={{ backgroundColor: category?.color || '#888' }}
          />
          <Text className='category-name'>{category?.name || '分区'}</Text>
        </View>
        <Text className='folder-count'>{folders.length} 个文件夹</Text>
      </View>

      {/* 文件夹列表 */}
      <ScrollView scrollY className='folders-list'>
        {folders.length === 0 ? (
          <View className='empty-state'>
            <Text className='empty-icon'>📁</Text>
            <Text className='empty-text'>暂无文件夹</Text>
            <Text className='empty-hint'>创建文件夹来整理你的知识卡片</Text>
          </View>
        ) : (
          folders.map((folder) => (
            <View key={folder.id} className='folder-card'>
              <View className='folder-main' onClick={() => handleEdit(folder)}>
                <View 
                  className='folder-icon'
                  style={{ backgroundColor: folder.color || '#888' }}
                >
                  <Text>📁</Text>
                </View>
                <View className='folder-info'>
                  <Text className='folder-name'>{folder.name}</Text>
                  <Text className='folder-meta'>
                    {folder._count?.cards || 0} 张卡片
                  </Text>
                </View>
                <View 
                  className={`status-badge ${folder.reviewStatus}`}
                  onClick={(e) => { e.stopPropagation(); handleToggleStatus(folder); }}
                >
                  <Text>
                    {folder.reviewStatus === 'normal' && '正常'}
                    {folder.reviewStatus === 'paused' && '暂停'}
                    {folder.reviewStatus === 'focused' && '重点'}
                  </Text>
                </View>
              </View>
              <View className='folder-actions'>
                <View className='action-btn' onClick={() => handleEdit(folder)}>
                  <Text>✏️ 编辑</Text>
                </View>
                <View className='action-btn danger' onClick={() => handleDelete(folder)}>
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
                {editingFolder ? '编辑文件夹' : '新建文件夹'}
              </Text>
              <Text className='modal-close' onClick={() => setShowModal(false)}>✕</Text>
            </View>

            <View className='modal-body'>
              <View className='form-item'>
                <Text className='form-label'>名称</Text>
                <Input
                  className='form-input'
                  value={folderName}
                  onInput={(e) => setFolderName(e.detail.value)}
                  placeholder='输入文件夹名称'
                  maxlength={20}
                />
              </View>

              <View className='form-item'>
                <Text className='form-label'>颜色</Text>
                <View className='color-grid'>
                  {PRESET_COLORS.map((color) => (
                    <View
                      key={color}
                      className={`color-item ${folderColor === color ? 'active' : ''}`}
                      style={{ backgroundColor: color }}
                      onClick={() => setFolderColor(color)}
                    >
                      {folderColor === color && <Text className='check'>✓</Text>}
                    </View>
                  ))}
                </View>
              </View>
            </View>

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
                {editingFolder ? '保存' : '创建'}
              </Button>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}
