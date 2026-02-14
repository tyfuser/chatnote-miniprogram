/**
 * 文档上传解析页面
 * 
 * 功能流程：
 * 1. 上传文档 → 获取 taskId
 * 2. 轮询任务状态 → 显示实时进度
 * 3. 完成后 → 引导查看笔记、生成卡片、生成思维导图
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useState, useEffect, useRef } from 'react'
import { View, Text, ScrollView, Switch, Picker } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { documentApi, categoryApi } from '../../services/api'
import type { Category, DocumentTask } from '../../types'
import './index.scss'

type UploadState = 'idle' | 'uploading' | 'processing' | 'completed' | 'failed'

export default function DocUpload() {
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [isBilingual, setIsBilingual] = useState(false)
  const [tasks, setTasks] = useState<DocumentTask[]>([])
  const [loading, setLoading] = useState(true)
  
  // 当前上传状态
  const [uploadState, setUploadState] = useState<UploadState>('idle')
  const [currentTaskId, setCurrentTaskId] = useState<string | null>(null)
  const [currentTask, setCurrentTask] = useState<DocumentTask | null>(null)
  
  // 轮询定时器
  const pollTimerRef = useRef<NodeJS.Timeout | null>(null)
  const taskListTimerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    fetchData()
    
    return () => {
      // 清理定时器
      if (pollTimerRef.current) clearInterval(pollTimerRef.current)
      if (taskListTimerRef.current) clearInterval(taskListTimerRef.current)
    }
  }, [])
  
  // 页面显示时刷新
  useDidShow(() => {
    fetchTasks()
  })

  // 当有任务在处理中时，启动轮询
  useEffect(() => {
    const hasProcessingTask = tasks.some(t => t.status === 'processing' || t.status === 'pending')
    
    if (hasProcessingTask && !taskListTimerRef.current) {
      taskListTimerRef.current = setInterval(fetchTasks, 3000)
    } else if (!hasProcessingTask && taskListTimerRef.current) {
      clearInterval(taskListTimerRef.current)
      taskListTimerRef.current = null
    }
    
    return () => {
      if (taskListTimerRef.current) {
        clearInterval(taskListTimerRef.current)
        taskListTimerRef.current = null
      }
    }
  }, [tasks])

  const fetchData = async () => {
    try {
      const [categoriesData, tasksResult] = await Promise.all([
        categoryApi.getAll(),
        documentApi.getTasks({ limit: 20 }),
      ])
      setCategories(categoriesData)
      setTasks(tasksResult.data || [])
    } catch (error) {
      console.error('获取数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchTasks = async () => {
    try {
      const result = await documentApi.getTasks({ limit: 20 })
      setTasks(result.data || [])
    } catch (error) {
      console.error('获取任务失败:', error)
    }
  }

  // 轮询单个任务状态
  const pollTaskStatus = async (taskId: string) => {
    try {
      const task = await documentApi.getTask(taskId) as DocumentTask
      setCurrentTask(task)
      
      if (task.status === 'completed') {
        setUploadState('completed')
        stopPolling()
        fetchTasks() // 刷新列表
        Taro.showToast({ title: '文档处理完成！', icon: 'success' })
      } else if (task.status === 'failed' || task.status === 'cancelled') {
        setUploadState('failed')
        stopPolling()
        fetchTasks()
      }
    } catch (error) {
      console.error('轮询任务状态失败:', error)
    }
  }

  const startPolling = (taskId: string) => {
    if (pollTimerRef.current) clearInterval(pollTimerRef.current)
    pollTimerRef.current = setInterval(() => pollTaskStatus(taskId), 2000)
    // 立即执行一次
    pollTaskStatus(taskId)
  }

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current)
      pollTimerRef.current = null
    }
  }

  const handleChooseFile = async () => {
    if (uploadState === 'uploading' || uploadState === 'processing') {
      Taro.showToast({ title: '请等待当前任务完成', icon: 'none' })
      return
    }
    
    try {
      const res = await Taro.chooseMessageFile({
        count: 1,
        type: 'file',
        extension: ['pdf', 'doc', 'docx', 'ppt', 'pptx'],
      })

      if (res.tempFiles.length === 0) return

      const file = res.tempFiles[0]
      
      // 检查文件大小（10MB）
      if (file.size > 10 * 1024 * 1024) {
        Taro.showToast({ title: '文件大小不能超过 10MB', icon: 'none' })
        return
      }

      setUploadState('uploading')
      setCurrentTask(null)
      Taro.showLoading({ title: '上传中...', mask: true })

      const result = await documentApi.upload(file.path, {
        categoryId: selectedCategoryId || undefined,
        isBilingual,
      }) as { taskId: string; fileName: string }

      Taro.hideLoading()
      
      if (result.taskId) {
        setCurrentTaskId(result.taskId)
        setUploadState('processing')
        Taro.showToast({ title: '开始处理文档...', icon: 'none' })
        
        // 开始轮询任务状态
        startPolling(result.taskId)
      } else {
        setUploadState('idle')
        Taro.showToast({ title: '上传成功', icon: 'success' })
        fetchTasks()
      }
    } catch (error: unknown) {
      Taro.hideLoading()
      setUploadState('failed')
      const errorMessage = error instanceof Error ? error.message : '上传失败'
      Taro.showToast({ title: errorMessage, icon: 'error' })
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

  // 查看生成的笔记
  const handleViewNote = (conversationId: string) => {
    Taro.navigateTo({ url: `/pages/note-detail/index?id=${conversationId}` })
  }

  // 生成思维导图
  const handleGenerateMindmap = (categoryId?: string) => {
    if (categoryId) {
      Taro.navigateTo({ url: `/pages/mindmap-generate/index?categoryId=${categoryId}` })
    } else {
      Taro.navigateTo({ url: '/pages/mindmap-generate/index' })
    }
  }

  const handleCancelTask = (taskId: string) => {
    Taro.showModal({
      title: '取消确认',
      content: '确定要取消这个任务吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await documentApi.cancelTask(taskId)
            Taro.showToast({ title: '已取消', icon: 'success' })
            if (taskId === currentTaskId) {
              stopPolling()
              setUploadState('idle')
              setCurrentTask(null)
            }
            fetchTasks()
          } catch (error) {
            Taro.showToast({ title: '取消失败', icon: 'error' })
          }
        }
      }
    })
  }

  const handleRetryTask = async (taskId: string) => {
    try {
      await documentApi.retryTask(taskId)
      Taro.showToast({ title: '已重试', icon: 'success' })
      setUploadState('processing')
      setCurrentTaskId(taskId)
      startPolling(taskId)
    } catch (error) {
      Taro.showToast({ title: '重试失败', icon: 'error' })
    }
  }

  const handleDeleteTask = (taskId: string) => {
    Taro.showModal({
      title: '删除确认',
      content: '确定要删除这个任务吗？',
      confirmColor: '#EF4444',
      success: async (res) => {
        if (res.confirm) {
          try {
            await documentApi.deleteTask(taskId)
            Taro.showToast({ title: '已删除', icon: 'success' })
            if (taskId === currentTaskId) {
              setUploadState('idle')
              setCurrentTask(null)
            }
            fetchTasks()
          } catch (error) {
            Taro.showToast({ title: '删除失败', icon: 'error' })
          }
        }
      }
    })
  }

  // 重置状态
  const handleReset = () => {
    setUploadState('idle')
    setCurrentTaskId(null)
    setCurrentTask(null)
    stopPolling()
  }

  const getStatusText = (status: string): string => {
    const map: Record<string, string> = {
      pending: '等待处理',
      processing: '处理中',
      completed: '已完成',
      failed: '失败',
      cancelled: '已取消',
    }
    return map[status] || status
  }

  const getStatusClass = (status: string): string => {
    return status || ''
  }

  const formatFileSize = (bytes?: number): string => {
    if (!bytes) return '-'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const categoryOptions = ['不选择分区', ...categories.map(c => c.name)]

  if (loading) {
    return (
      <View className='doc-upload-page'>
        <View className='loading'>
          <View className='loading-spinner' />
          <Text>加载中...</Text>
        </View>
      </View>
    )
  }

  // 处理中状态
  if (uploadState === 'processing' && currentTask) {
    const progress = currentTask.totalPages > 0 
      ? Math.round((currentTask.currentPage / currentTask.totalPages) * 100)
      : 0
    
    return (
      <View className='doc-upload-page'>
        <View className='processing-section'>
          <View className='processing-card'>
            <View className='processing-icon'>
              <View className='spinner' />
            </View>
            <Text className='processing-title'>正在解析文档</Text>
            <Text className='processing-file'>{currentTask.fileName}</Text>
            
            <View className='progress-container'>
              <View className='progress-bar'>
                <View className='progress-fill' style={{ width: `${progress}%` }} />
              </View>
              <Text className='progress-text'>
                {currentTask.currentPage} / {currentTask.totalPages} 页 ({progress}%)
              </Text>
            </View>
            
            <Text className='processing-hint'>
              AI 正在逐页分析文档内容，请耐心等待...
            </Text>
            
            <View className='cancel-btn' onClick={() => handleCancelTask(currentTask.id)}>
              <Text>取消处理</Text>
            </View>
          </View>
        </View>
      </View>
    )
  }

  // 完成状态
  if (uploadState === 'completed' && currentTask) {
    return (
      <View className='doc-upload-page'>
        <View className='completed-section'>
          <View className='completed-card'>
            <Text className='completed-icon'>✅</Text>
            <Text className='completed-title'>文档处理完成！</Text>
            <Text className='completed-file'>{currentTask.fileName}</Text>
            <Text className='completed-info'>
              共 {currentTask.totalPages} 页已解析，AI 讲解笔记已生成
            </Text>
            
            <View className='action-buttons'>
              {currentTask.conversationId && (
                <View 
                  className='action-btn primary'
                  onClick={() => handleViewNote(currentTask.conversationId!)}
                >
                  <Text className='btn-icon'>📝</Text>
                  <Text>查看笔记</Text>
                </View>
              )}
              
              {currentTask.categoryId && (
                <View 
                  className='action-btn secondary'
                  onClick={() => handleGenerateMindmap(currentTask.categoryId)}
                >
                  <Text className='btn-icon'>🗺️</Text>
                  <Text>生成思维导图</Text>
                </View>
              )}
              
              <View 
                className='action-btn'
                onClick={() => Taro.navigateTo({ url: '/pages/cards/index' })}
              >
                <Text className='btn-icon'>🎴</Text>
                <Text>查看卡片</Text>
              </View>
            </View>
            
            <View className='tip-section'>
              <Text className='tip-title'>💡 后续操作提示</Text>
              <Text className='tip-text'>• 查看笔记：阅读 AI 对每页的详细讲解，并可选择消息生成卡片</Text>
              <Text className='tip-text'>• 生成思维导图：整合同分区笔记，同时生成知识卡片</Text>
              <Text className='tip-text'>• 提示：建议将文档归到分区，便于生成结构化内容</Text>
            </View>
            
            <View className='continue-btn' onClick={handleReset}>
              <Text>继续上传</Text>
            </View>
          </View>
        </View>
      </View>
    )
  }

  // 默认状态（上传界面）
  return (
    <View className='doc-upload-page'>
      {/* 上传区域 */}
      <View className='upload-section'>
        <View 
          className={`upload-card ${uploadState === 'uploading' ? 'uploading' : ''}`}
          onClick={handleChooseFile}
        >
          {uploadState === 'uploading' ? (
            <>
              <View className='upload-spinner' />
              <Text className='upload-title'>上传中...</Text>
            </>
          ) : (
            <>
              <Text className='upload-icon'>📄</Text>
              <Text className='upload-title'>选择文档</Text>
              <Text className='upload-hint'>支持 PDF、Word、PPT，最大 10MB</Text>
            </>
          )}
        </View>

        {/* 选项 */}
        <View className='options'>
          <View className='option-item'>
            <View className='option-info'>
              <Text className='option-label'>分区</Text>
              <Text className='option-hint'>归类文档便于后续整理</Text>
            </View>
            <Picker
              mode='selector'
              range={categoryOptions}
              value={selectedCategoryId ? categories.findIndex(c => c.id === selectedCategoryId) + 1 : 0}
              onChange={handleCategoryChange}
            >
              <View className='option-picker'>
                <Text>
                  {selectedCategoryId 
                    ? categories.find(c => c.id === selectedCategoryId)?.name 
                    : '选择分区'}
                </Text>
                <Text className='arrow'>▼</Text>
              </View>
            </Picker>
          </View>

          <View className='option-item'>
            <View className='option-info'>
              <Text className='option-label'>双语翻译</Text>
              <Text className='option-hint'>同时生成中英文讲解</Text>
            </View>
            <Switch 
              checked={isBilingual} 
              onChange={(e) => setIsBilingual(e.detail.value)}
              color='#f59e0b'
            />
          </View>
        </View>
        
        {/* 流程说明 */}
        <View className='flow-section'>
          <Text className='flow-title'>📚 文档处理流程</Text>
          <View className='flow-steps'>
            <View className='flow-step'>
              <View className='step-number'><Text>1</Text></View>
              <View className='step-content'>
                <Text className='step-title'>上传文档</Text>
                <Text className='step-desc'>选择 PDF/Word/PPT 文件</Text>
              </View>
            </View>
            <View className='flow-step'>
              <View className='step-number'><Text>2</Text></View>
              <View className='step-content'>
                <Text className='step-title'>AI 解析</Text>
                <Text className='step-desc'>逐页分析并生成讲解</Text>
              </View>
            </View>
            <View className='flow-step'>
              <View className='step-number'><Text>3</Text></View>
              <View className='step-content'>
                <Text className='step-title'>生成内容</Text>
                <Text className='step-desc'>笔记、卡片、思维导图</Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* 任务列表 */}
      <View className='tasks-section'>
        <View className='section-header'>
          <Text className='section-title'>📋 历史任务</Text>
          <Text className='refresh-btn' onClick={fetchTasks}>刷新</Text>
        </View>

        <ScrollView scrollY className='tasks-list'>
          {tasks.length === 0 ? (
            <View className='empty-state'>
              <Text className='empty-icon'>📭</Text>
              <Text className='empty-text'>暂无处理任务</Text>
              <Text className='empty-hint'>上传文档开始使用</Text>
            </View>
          ) : (
            tasks.map((task) => (
              <View key={task.id} className='task-card'>
                <View className='task-main'>
                  <View className='task-info'>
                    <Text className='task-name'>{task.fileName}</Text>
                    <Text className='task-meta'>
                      {formatFileSize(task.fileSize)} · {task.totalPages || '?'} 页
                    </Text>
                  </View>
                  <View className={`task-status ${getStatusClass(task.status)}`}>
                    <Text>{getStatusText(task.status)}</Text>
                  </View>
                </View>

                {(task.status === 'processing' || task.status === 'pending') && task.totalPages > 0 && (
                  <View className='task-progress'>
                    <View 
                      className='progress-bar'
                      style={{ width: `${(task.currentPage / task.totalPages) * 100}%` }}
                    />
                    <Text className='progress-text'>
                      {task.currentPage} / {task.totalPages} 页
                    </Text>
                  </View>
                )}

                {task.error && (
                  <View className='task-error'>
                    <Text>❌ {task.error}</Text>
                  </View>
                )}

                <View className='task-actions'>
                  {(task.status === 'processing' || task.status === 'pending') && (
                    <View className='action-btn' onClick={() => handleCancelTask(task.id)}>
                      <Text>取消</Text>
                    </View>
                  )}
                  {task.status === 'failed' && (
                    <View className='action-btn' onClick={() => handleRetryTask(task.id)}>
                      <Text>重试</Text>
                    </View>
                  )}
                  {['completed', 'failed', 'cancelled'].includes(task.status) && (
                    <View className='action-btn danger' onClick={() => handleDeleteTask(task.id)}>
                      <Text>删除</Text>
                    </View>
                  )}
                  {task.status === 'completed' && task.conversationId && (
                    <View 
                      className='action-btn primary'
                      onClick={() => handleViewNote(task.conversationId!)}
                    >
                      <Text>查看笔记</Text>
                    </View>
                  )}
                  {task.status === 'completed' && task.categoryId && (
                    <View 
                      className='action-btn'
                      onClick={() => handleGenerateMindmap(task.categoryId)}
                    >
                      <Text>思维导图</Text>
                    </View>
                  )}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </View>
  )
}
