/**
 * 创建帖子页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useState, useEffect } from 'react'
import { View, Text, Input, Textarea, ScrollView, Switch, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { postApi, generatedNoteApi, cardApi, categoryApi } from '../../services/api'
import type { GeneratedNote, KnowledgeCard, Category } from '../../types'
import './index.scss'

export default function PostCreate() {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [allowFork, setAllowFork] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // 嵌入内容
  const [selectedNotes, setSelectedNotes] = useState<GeneratedNote[]>([])
  const [selectedCards, setSelectedCards] = useState<KnowledgeCard[]>([])
  
  // 弹窗
  const [showNotePicker, setShowNotePicker] = useState(false)
  const [showCardPicker, setShowCardPicker] = useState(false)
  const [availableNotes, setAvailableNotes] = useState<GeneratedNote[]>([])
  const [availableCards, setAvailableCards] = useState<KnowledgeCard[]>([])
  const [loadingNotes, setLoadingNotes] = useState(false)
  const [loadingCards, setLoadingCards] = useState(false)

  // 加载可用的笔记和卡片
  const loadAvailableNotes = async () => {
    if (availableNotes.length > 0) {
      setShowNotePicker(true)
      return
    }
    setLoadingNotes(true)
    try {
      const result = await generatedNoteApi.getAll({ limit: 50 })
      setAvailableNotes(result.data)
      setShowNotePicker(true)
    } catch (error) {
      Taro.showToast({ title: '加载失败', icon: 'error' })
    } finally {
      setLoadingNotes(false)
    }
  }

  const loadAvailableCards = async () => {
    if (availableCards.length > 0) {
      setShowCardPicker(true)
      return
    }
    setLoadingCards(true)
    try {
      const result = await cardApi.getAll({ limit: 50 })
      setAvailableCards(result.data)
      setShowCardPicker(true)
    } catch (error) {
      Taro.showToast({ title: '加载失败', icon: 'error' })
    } finally {
      setLoadingCards(false)
    }
  }

  const handleAddTag = () => {
    const tag = tagInput.trim()
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag])
      setTagInput('')
    }
  }

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag))
  }

  const handleSelectNote = (note: GeneratedNote) => {
    if (!selectedNotes.find(n => n.id === note.id)) {
      setSelectedNotes([...selectedNotes, note])
    }
    setShowNotePicker(false)
  }

  const handleSelectCard = (card: KnowledgeCard) => {
    if (!selectedCards.find(c => c.id === card.id)) {
      setSelectedCards([...selectedCards, card])
    }
    setShowCardPicker(false)
  }

  const handleRemoveNote = (noteId: string) => {
    setSelectedNotes(selectedNotes.filter(n => n.id !== noteId))
  }

  const handleRemoveCard = (cardId: string) => {
    setSelectedCards(selectedCards.filter(c => c.id !== cardId))
  }

  const handleSubmit = async () => {
    if (!title.trim()) {
      Taro.showToast({ title: '请输入标题', icon: 'none' })
      return
    }
    if (!content.trim() && selectedNotes.length === 0 && selectedCards.length === 0) {
      Taro.showToast({ title: '请输入内容或添加嵌入内容', icon: 'none' })
      return
    }

    setIsSubmitting(true)
    try {
      const result = await postApi.create({
        title: title.trim(),
        content: content.trim(),
        isPublic,
        allowFork,
        tags,
        noteIds: selectedNotes.map(n => n.id),
        cardIds: selectedCards.map(c => c.id),
      })

      Taro.showToast({ title: '发布成功', icon: 'success' })
      
      setTimeout(() => {
        Taro.redirectTo({ url: `/pages/post-detail/index?id=${result.id}` })
      }, 1000)
    } catch (error) {
      Taro.showToast({ title: '发布失败', icon: 'error' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <View className='post-create-page'>
      <ScrollView scrollY className='content'>
        {/* 标题 */}
        <View className='form-section'>
          <Text className='form-label'>标题 *</Text>
          <Input
            className='form-input'
            value={title}
            onInput={(e) => setTitle(e.detail.value)}
            placeholder='输入帖子标题...'
            maxlength={100}
          />
        </View>

        {/* 内容 */}
        <View className='form-section'>
          <Text className='form-label'>内容</Text>
          <Textarea
            className='form-textarea'
            value={content}
            onInput={(e) => setContent(e.detail.value)}
            placeholder='分享你的学习心得、笔记总结...'
            maxlength={5000}
          />
          <Text className='form-hint'>支持 Markdown 格式</Text>
        </View>

        {/* 嵌入内容 */}
        <View className='form-section'>
          <Text className='form-label'>嵌入内容</Text>
          <View className='embed-buttons'>
            <View className='embed-btn' onClick={loadAvailableNotes}>
              <Text className='icon'>🗺️</Text>
              <Text>{loadingNotes ? '加载中...' : '嵌入思维导图'}</Text>
            </View>
            <View className='embed-btn' onClick={loadAvailableCards}>
              <Text className='icon'>📇</Text>
              <Text>{loadingCards ? '加载中...' : '嵌入知识卡片'}</Text>
            </View>
          </View>

          {/* 已选笔记 */}
          {selectedNotes.length > 0 && (
            <View className='selected-items'>
              <Text className='selected-label'>已嵌入的思维导图：</Text>
              <View className='items-list'>
                {selectedNotes.map((note) => (
                  <View key={note.id} className='selected-item note'>
                    <Text className='item-icon'>🗺️</Text>
                    <Text className='item-text'>{note.categoryName || '思维导图'}</Text>
                    <Text className='remove-btn' onClick={() => handleRemoveNote(note.id)}>✕</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* 已选卡片 */}
          {selectedCards.length > 0 && (
            <View className='selected-items'>
              <Text className='selected-label'>已嵌入的知识卡片：</Text>
              <View className='items-list'>
                {selectedCards.map((card) => (
                  <View key={card.id} className='selected-item card'>
                    <Text className='item-icon'>📇</Text>
                    <Text className='item-text'>{card.front.slice(0, 20)}</Text>
                    <Text className='remove-btn' onClick={() => handleRemoveCard(card.id)}>✕</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* 标签 */}
        <View className='form-section'>
          <Text className='form-label'>标签</Text>
          <View className='tag-input-row'>
            <Input
              className='tag-input'
              value={tagInput}
              onInput={(e) => setTagInput(e.detail.value)}
              placeholder='添加标签...'
              maxlength={20}
              confirmType='done'
              onConfirm={handleAddTag}
            />
            <View className='add-tag-btn' onClick={handleAddTag}>
              <Text>添加</Text>
            </View>
          </View>
          {tags.length > 0 && (
            <View className='tags-list'>
              {tags.map((tag) => (
                <View key={tag} className='tag-item'>
                  <Text>#{tag}</Text>
                  <Text className='remove-btn' onClick={() => handleRemoveTag(tag)}>✕</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* 设置 */}
        <View className='form-section settings'>
          <View className='setting-item'>
            <View className='setting-info'>
              <Text className='setting-icon'>🌐</Text>
              <Text className='setting-label'>公开帖子</Text>
            </View>
            <Switch checked={isPublic} onChange={(e) => setIsPublic(e.detail.value)} color='#f59e0b' />
          </View>
          <View className='setting-item'>
            <View className='setting-info'>
              <Text className='setting-icon'>📋</Text>
              <Text className='setting-label'>允许他人复制内容</Text>
            </View>
            <Switch checked={allowFork} onChange={(e) => setAllowFork(e.detail.value)} color='#f59e0b' />
          </View>
        </View>

        <View className='safe-area-bottom' />
      </ScrollView>

      {/* 底部按钮 */}
      <View className='footer'>
        <Button
          className='submit-btn'
          onClick={handleSubmit}
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          发布帖子
        </Button>
      </View>

      {/* 笔记选择弹窗 */}
      {showNotePicker && (
        <View className='picker-modal'>
          <View className='picker-mask' onClick={() => setShowNotePicker(false)} />
          <View className='picker-content'>
            <View className='picker-header'>
              <Text className='picker-title'>选择思维导图</Text>
              <Text className='picker-close' onClick={() => setShowNotePicker(false)}>✕</Text>
            </View>
            <ScrollView scrollY className='picker-list'>
              {availableNotes.length === 0 ? (
                <View className='picker-empty'>
                  <Text>暂无可用的思维导图</Text>
                </View>
              ) : (
                availableNotes.map((note) => (
                  <View 
                    key={note.id} 
                    className={`picker-item ${selectedNotes.find(n => n.id === note.id) ? 'selected' : ''}`}
                    onClick={() => handleSelectNote(note)}
                  >
                    <View className='picker-item-info'>
                      <Text className='picker-item-title'>{note.categoryName || '思维导图'}</Text>
                      <Text className='picker-item-meta'>
                        {note.conversationCount || 0} 篇对话 · {note.model || '-'}
                      </Text>
                    </View>
                    {selectedNotes.find(n => n.id === note.id) && (
                      <Text className='check-icon'>✓</Text>
                    )}
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      )}

      {/* 卡片选择弹窗 */}
      {showCardPicker && (
        <View className='picker-modal'>
          <View className='picker-mask' onClick={() => setShowCardPicker(false)} />
          <View className='picker-content'>
            <View className='picker-header'>
              <Text className='picker-title'>选择知识卡片</Text>
              <Text className='picker-close' onClick={() => setShowCardPicker(false)}>✕</Text>
            </View>
            <ScrollView scrollY className='picker-list'>
              {availableCards.length === 0 ? (
                <View className='picker-empty'>
                  <Text>暂无可用的知识卡片</Text>
                </View>
              ) : (
                availableCards.map((card) => (
                  <View 
                    key={card.id} 
                    className={`picker-item ${selectedCards.find(c => c.id === card.id) ? 'selected' : ''}`}
                    onClick={() => handleSelectCard(card)}
                  >
                    <View className='picker-item-info'>
                      <Text className='picker-item-title'>{card.front.slice(0, 30)}</Text>
                      <Text className='picker-item-meta'>
                        {card.category?.name || '未分区'}
                      </Text>
                    </View>
                    {selectedCards.find(c => c.id === card.id) && (
                      <Text className='check-icon'>✓</Text>
                    )}
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      )}
    </View>
  )
}
