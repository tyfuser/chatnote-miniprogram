/**
 * AI 助手页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState, useRef } from 'react'
import { View, Text, ScrollView, Input, Textarea } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { aiApi, categoryApi } from '../../services/api'
import type { Category } from '../../types'
import './index.scss'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  references?: { conversationId: string; conversationTitle: string; snippet: string }[]
  isLoading?: boolean
}

export default function AIAssistant() {
  const [categories, setCategories] = useState<Category[]>([])
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [sessions, setSessions] = useState<{ id: string; title: string; createdAt: string }[]>([])
  const [currentSession, setCurrentSession] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [inputText, setInputText] = useState('')
  const [sending, setSending] = useState(false)
  const [showCategoryPicker, setShowCategoryPicker] = useState(false)
  const scrollViewRef = useRef<string>('')

  useEffect(() => {
    fetchCategories()
    fetchSessions()
  }, [])

  const fetchCategories = async () => {
    try {
      const data = await categoryApi.getAll()
      setCategories(data)
    } catch (error) {
      console.error('获取分区失败:', error)
    }
  }

  const fetchSessions = async () => {
    try {
      const data = await aiApi.getSessions()
      setSessions(data)
    } catch (error) {
      console.error('获取会话列表失败:', error)
    }
  }

  const loadSession = async (sessionId: string) => {
    try {
      Taro.showLoading({ title: '加载中...' })
      const data = await aiApi.getSession(sessionId)
      setCurrentSession(sessionId)
      setMessages(data.messages.map((m, i) => ({
        id: `${i}`,
        role: m.role as 'user' | 'assistant',
        content: m.content,
        references: m.references as Message['references'],
      })))
    } catch (error) {
      console.error('加载会话失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'error' })
    } finally {
      Taro.hideLoading()
    }
  }

  const createNewSession = async () => {
    if (selectedCategories.length === 0) {
      Taro.showToast({ title: '请选择知识库', icon: 'none' })
      setShowCategoryPicker(true)
      return
    }

    try {
      const result = await aiApi.createSession(selectedCategories)
      setCurrentSession(result.id)
      setMessages([])
      fetchSessions()
    } catch (error) {
      console.error('创建会话失败:', error)
      Taro.showToast({ title: '创建失败', icon: 'error' })
    }
  }

  const sendMessage = async () => {
    if (!inputText.trim() || sending) return

    if (!currentSession) {
      await createNewSession()
      if (!currentSession) return
    }

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: inputText.trim(),
    }

    const assistantMessage: Message = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      content: '',
      isLoading: true,
    }

    setMessages(prev => [...prev, userMessage, assistantMessage])
    setInputText('')
    setSending(true)

    // 滚动到底部
    scrollViewRef.current = `msg-${assistantMessage.id}`

    try {
      // 小程序不支持 SSE，使用普通请求
      const result = await aiApi.chat(currentSession!, userMessage.content)
      
      setMessages(prev => prev.map(m => 
        m.id === assistantMessage.id 
          ? { ...m, content: result.content, references: result.references, isLoading: false }
          : m
      ))
    } catch (error) {
      console.error('发送消息失败:', error)
      setMessages(prev => prev.map(m => 
        m.id === assistantMessage.id 
          ? { ...m, content: '抱歉，发生了错误，请重试。', isLoading: false }
          : m
      ))
      Taro.showToast({ title: '发送失败', icon: 'error' })
    } finally {
      setSending(false)
    }
  }

  const toggleCategory = (categoryId: string) => {
    setSelectedCategories(prev => 
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    )
  }

  return (
    <View className='ai-page'>
      {/* 顶部工具栏 */}
      <View className='toolbar'>
        <View className='toolbar-left'>
          <View className='category-selector' onClick={() => setShowCategoryPicker(!showCategoryPicker)}>
            <Text className='selector-icon'>📚</Text>
            <Text className='selector-text'>
              {selectedCategories.length > 0 
                ? `${selectedCategories.length} 个知识库` 
                : '选择知识库'}
            </Text>
            <Text className='selector-arrow'>▼</Text>
          </View>
        </View>
        <View className='toolbar-right'>
          <View className='new-chat-btn' onClick={() => {
            setCurrentSession(null)
            setMessages([])
          }}>
            <Text>新对话</Text>
          </View>
        </View>
      </View>

      {/* 知识库选择器 */}
      {showCategoryPicker && (
        <View className='category-picker'>
          <View className='picker-header'>
            <Text className='picker-title'>选择知识库</Text>
            <Text className='picker-done' onClick={() => setShowCategoryPicker(false)}>完成</Text>
          </View>
          <View className='picker-list'>
            {categories.map(cat => (
              <View 
                key={cat.id}
                className={`picker-item ${selectedCategories.includes(cat.id) ? 'selected' : ''}`}
                onClick={() => toggleCategory(cat.id)}
              >
                <View className='item-color' style={{ backgroundColor: cat.color }} />
                <Text className='item-name'>{cat.name}</Text>
                {selectedCategories.includes(cat.id) && (
                  <Text className='item-check'>✓</Text>
                )}
              </View>
            ))}
          </View>
        </View>
      )}

      {/* 消息列表 */}
      <ScrollView 
        scrollY 
        className='messages-container'
        scrollIntoView={scrollViewRef.current}
        scrollWithAnimation
      >
        {messages.length === 0 ? (
          <View className='empty-chat'>
            <Text className='empty-icon'>🤖</Text>
            <Text className='empty-title'>AI 智能助手</Text>
            <Text className='empty-desc'>基于你的笔记知识库进行问答</Text>
            <View className='suggestions'>
              <Text className='suggestions-title'>试试问我：</Text>
              {['总结一下我学过的内容', '帮我回顾最近的笔记', '解释一下某个概念'].map((s, i) => (
                <View 
                  key={i} 
                  className='suggestion-item'
                  onClick={() => setInputText(s)}
                >
                  <Text>{s}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <>
            {messages.map(msg => (
              <View 
                key={msg.id} 
                id={`msg-${msg.id}`}
                className={`message-item ${msg.role}`}
              >
                <View className='message-avatar'>
                  <Text>{msg.role === 'user' ? '👤' : '🤖'}</Text>
                </View>
                <View className='message-content'>
                  {msg.isLoading ? (
                    <View className='loading-dots'>
                      <View className='dot' />
                      <View className='dot' />
                      <View className='dot' />
                    </View>
                  ) : (
                    <>
                      <Text className='message-text'>{msg.content}</Text>
                      {msg.references && msg.references.length > 0 && (
                        <View className='references'>
                          <Text className='ref-title'>📎 参考来源</Text>
                          {msg.references.map((ref, i) => (
                            <View key={i} className='ref-item'>
                              <Text className='ref-name'>{ref.conversationTitle}</Text>
                            </View>
                          ))}
                        </View>
                      )}
                    </>
                  )}
                </View>
              </View>
            ))}
          </>
        )}
        <View className='scroll-padding' />
      </ScrollView>

      {/* 输入区域 */}
      <View className='input-area'>
        <View className='input-container'>
          <Textarea
            className='message-input'
            placeholder='输入你的问题...'
            value={inputText}
            onInput={(e) => setInputText(e.detail.value)}
            maxlength={2000}
            autoHeight
            showConfirmBar={false}
          />
          <View 
            className={`send-btn ${(!inputText.trim() || sending) ? 'disabled' : ''}`}
            onClick={sendMessage}
          >
            <Text>{sending ? '...' : '→'}</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
