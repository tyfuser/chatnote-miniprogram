/**
 * 笔记详情页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState } from 'react'
import { View, Text, ScrollView, RichText, Textarea, Button, Picker } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { conversationApi, cardApi, categoryApi, folderApi } from '../../services/api'
import type { Conversation, Message, Category, CardFolder } from '../../types'
import './index.scss'

export default function NoteDetail() {
  const router = useRouter()
  const { id } = router.params
  const [conversation, setConversation] = useState<Conversation & { messages: Message[] } | null>(null)
  const [loading, setLoading] = useState(true)
  
  // 生成卡片弹窗
  const [showCardModal, setShowCardModal] = useState(false)
  const [selectedMessages, setSelectedMessages] = useState<Set<string>>(new Set())
  const [cardFront, setCardFront] = useState('')
  const [cardBack, setCardBack] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [folders, setFolders] = useState<CardFolder[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [selectedFolderId, setSelectedFolderId] = useState('')
  const [creatingCard, setCreatingCard] = useState(false)

  useEffect(() => {
    if (id) {
      fetchConversation()
    }
  }, [id])

  useEffect(() => {
    if (selectedCategoryId) {
      fetchFolders()
    } else {
      setFolders([])
      setSelectedFolderId('')
    }
  }, [selectedCategoryId])

  const fetchCategories = async () => {
    try {
      const data = await categoryApi.getAll()
      setCategories(data)
      // 如果对话有分区，默认选中
      if (conversation?.categoryId) {
        setSelectedCategoryId(conversation.categoryId)
      }
    } catch (error) {
      console.error('获取分区失败:', error)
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

  const fetchConversation = async () => {
    try {
      setLoading(true)
      const data = await conversationApi.getOne(id!)
      setConversation(data)
      
      // 设置页面标题
      Taro.setNavigationBarTitle({ title: data.title })
    } catch (error) {
      console.error('获取笔记详情失败:', error)
      Taro.showToast({ title: '获取失败', icon: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const getPlatformName = (platform: string): string => {
    const names: Record<string, string> = {
      chatgpt: 'ChatGPT',
      claude: 'Claude',
      doubao: '豆包',
      gemini: 'Gemini',
      other: '其他',
    }
    return names[platform] || platform
  }

  const formatMessageContent = (content: string): string => {
    // 简单的 Markdown 转换
    // 代码块
    content = content.replace(/```(\w*)\n([\s\S]*?)```/g, '<pre class="code-block">$2</pre>')
    // 行内代码
    content = content.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
    // 加粗
    content = content.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    // 斜体
    content = content.replace(/\*([^*]+)\*/g, '<em>$1</em>')
    // 换行
    content = content.replace(/\n/g, '<br/>')
    
    return content
  }

  const handleOpenCardModal = async () => {
    await fetchCategories()
    setSelectedMessages(new Set())
    setCardFront('')
    setCardBack('')
    if (conversation?.categoryId) {
      setSelectedCategoryId(conversation.categoryId)
    }
    setShowCardModal(true)
  }

  const handleToggleMessage = (messageId: string) => {
    const newSet = new Set(selectedMessages)
    if (newSet.has(messageId)) {
      newSet.delete(messageId)
    } else {
      newSet.add(messageId)
    }
    setSelectedMessages(newSet)
    
    // 自动填充卡片内容
    if (conversation) {
      const selectedMsgs = conversation.messages.filter(m => newSet.has(m.id))
      if (selectedMsgs.length > 0) {
        // 用户消息作为正面，AI 消息作为背面
        const userMsgs = selectedMsgs.filter(m => m.role === 'user')
        const aiMsgs = selectedMsgs.filter(m => m.role === 'assistant')
        
        if (userMsgs.length > 0) {
          setCardFront(userMsgs.map(m => m.content).join('\n\n'))
        }
        if (aiMsgs.length > 0) {
          setCardBack(aiMsgs.map(m => m.content).join('\n\n'))
        }
      }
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

  const handleCreateCard = async () => {
    if (!cardFront.trim()) {
      Taro.showToast({ title: '请输入正面内容', icon: 'none' })
      return
    }
    if (!cardBack.trim()) {
      Taro.showToast({ title: '请输入背面内容', icon: 'none' })
      return
    }

    setCreatingCard(true)
    try {
      await cardApi.create({
        front: cardFront.trim(),
        back: cardBack.trim(),
        categoryId: selectedCategoryId || undefined,
        folderId: selectedFolderId || undefined,
      })

      Taro.showToast({ title: '卡片创建成功', icon: 'success' })
      setShowCardModal(false)
    } catch (error) {
      Taro.showToast({ title: '创建失败', icon: 'error' })
    } finally {
      setCreatingCard(false)
    }
  }

  if (loading) {
    return (
      <View className='loading-page'>
        <Text>加载中...</Text>
      </View>
    )
  }

  if (!conversation) {
    return (
      <View className='error-page'>
        <Text className='error-icon'>😕</Text>
        <Text className='error-text'>笔记不存在</Text>
      </View>
    )
  }

  return (
    <View className='detail-page'>
      <ScrollView scrollY className='detail-content'>
        {/* 标题区域 */}
        <View className='detail-header'>
          <Text className='detail-title'>{conversation.title}</Text>
          <View className='detail-meta'>
            <Text className='meta-platform'>{getPlatformName(conversation.platform)}</Text>
            {conversation.category && (
              <View className='meta-category' style={{ borderColor: conversation.category.color }}>
                <View className='category-dot' style={{ backgroundColor: conversation.category.color }} />
                <Text>{conversation.category.name}</Text>
              </View>
            )}
          </View>
        </View>

        {/* 笔记备注 */}
        {conversation.note && (
          <View className='note-section'>
            <Text className='section-title'>📝 笔记</Text>
            <View className='note-content'>
              <RichText nodes={formatMessageContent(conversation.note)} />
            </View>
          </View>
        )}

        {/* 对话内容 */}
        <View className='messages-section'>
          <Text className='section-title'>💬 对话内容</Text>
          <View className='messages-list'>
            {conversation.messages.map((message, index) => (
              <View 
                key={message.id} 
                className={`message-item ${message.role}`}
              >
                <View className='message-header'>
                  <Text className='role-icon'>
                    {message.role === 'user' ? '👤' : '🤖'}
                  </Text>
                  <Text className='role-name'>
                    {message.role === 'user' ? '你' : 'AI'}
                  </Text>
                </View>
                <View className='message-content'>
                  <RichText nodes={formatMessageContent(message.content)} />
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* 底部信息 */}
        <View className='detail-footer'>
          <Text className='footer-time'>
            更新于 {new Date(conversation.updatedAt).toLocaleString('zh-CN')}
          </Text>
        </View>

        <View className='safe-area-bottom' />
      </ScrollView>

      {/* 底部操作栏 */}
      <View className='action-bar'>
        <View className='action-btn' onClick={() => {
          Taro.navigateTo({ url: `/pages/ai-assistant/index?conversationId=${conversation.id}` })
        }}>
          <Text className='action-icon'>🤖</Text>
          <Text>AI 提问</Text>
        </View>
        <View className='action-btn' onClick={() => {
          Taro.setClipboardData({
            data: conversation.messages.map(m => 
              `${m.role === 'user' ? '用户' : 'AI'}: ${m.content}`
            ).join('\n\n'),
            success: () => Taro.showToast({ title: '已复制', icon: 'success' })
          })
        }}>
          <Text className='action-icon'>📋</Text>
          <Text>复制</Text>
        </View>
        <View className='action-btn primary' onClick={handleOpenCardModal}>
          <Text className='action-icon'>🎴</Text>
          <Text>生成卡片</Text>
        </View>
      </View>

      {/* 生成卡片弹窗 */}
      {showCardModal && conversation && (
        <View className='card-modal'>
          <View className='modal-mask' onClick={() => setShowCardModal(false)} />
          <View className='modal-content'>
            <View className='modal-header'>
              <Text className='modal-title'>生成知识卡片</Text>
              <Text className='modal-close' onClick={() => setShowCardModal(false)}>✕</Text>
            </View>

            <ScrollView scrollY className='modal-body'>
              {/* 选择消息 */}
              <View className='form-section'>
                <Text className='form-label'>选择对话内容（点击选择）</Text>
                <View className='messages-select'>
                  {conversation.messages.map((msg) => (
                    <View 
                      key={msg.id}
                      className={`select-message ${msg.role} ${selectedMessages.has(msg.id) ? 'selected' : ''}`}
                      onClick={() => handleToggleMessage(msg.id)}
                    >
                      <View className='select-check'>
                        {selectedMessages.has(msg.id) ? '✓' : ''}
                      </View>
                      <View className='select-content'>
                        <Text className='select-role'>{msg.role === 'user' ? '👤 你' : '🤖 AI'}</Text>
                        <Text className='select-text'>{msg.content.slice(0, 60)}...</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              {/* 卡片正面 */}
              <View className='form-section'>
                <Text className='form-label'>正面（问题）*</Text>
                <Textarea
                  className='form-textarea'
                  value={cardFront}
                  onInput={(e) => setCardFront(e.detail.value)}
                  placeholder='输入卡片正面内容...'
                  maxlength={1000}
                />
              </View>

              {/* 卡片背面 */}
              <View className='form-section'>
                <Text className='form-label'>背面（答案）*</Text>
                <Textarea
                  className='form-textarea'
                  value={cardBack}
                  onInput={(e) => setCardBack(e.detail.value)}
                  placeholder='输入卡片背面内容...'
                  maxlength={2000}
                />
              </View>

              {/* 分区选择 */}
              <View className='form-section'>
                <Text className='form-label'>分区</Text>
                <Picker
                  mode='selector'
                  range={['不选择分区', ...categories.map(c => c.name)]}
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
                    range={['不选择文件夹', ...folders.map(f => f.name)]}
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
            </ScrollView>

            <View className='modal-footer'>
              <Button 
                className='cancel-btn'
                onClick={() => setShowCardModal(false)}
              >
                取消
              </Button>
              <Button
                className='submit-btn'
                onClick={handleCreateCard}
                loading={creatingCard}
                disabled={creatingCard}
              >
                创建卡片
              </Button>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}
