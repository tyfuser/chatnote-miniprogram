/**
 * 卡片复习页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState } from 'react'
import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { cardApi } from '../../services/api'
import type { KnowledgeCard } from '../../types'
import './index.scss'

// SM-2 算法评分
const QUALITY_OPTIONS = [
  { label: '完全忘记', value: 0, color: '#E74C3C' },
  { label: '很难想起', value: 1, color: '#E67E22' },
  { label: '勉强记得', value: 2, color: '#F1C40F' },
  { label: '稍有困难', value: 3, color: '#3498DB' },
  { label: '记得清楚', value: 4, color: '#2ECC71' },
  { label: '非常熟悉', value: 5, color: '#27AE60' },
]

export default function CardReview() {
  const [cards, setCards] = useState<KnowledgeCard[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showAnswer, setShowAnswer] = useState(false)
  const [loading, setLoading] = useState(true)
  const [reviewing, setReviewing] = useState(false)
  const [completedCount, setCompletedCount] = useState(0)

  useEffect(() => {
    fetchDueCards()
  }, [])

  const fetchDueCards = async () => {
    try {
      setLoading(true)
      const data = await cardApi.getDue({ limit: 50 })
      setCards(data)
    } catch (error) {
      console.error('获取待复习卡片失败:', error)
      Taro.showToast({ title: '获取失败', icon: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const currentCard = cards[currentIndex]

  const handleShowAnswer = () => {
    setShowAnswer(true)
  }

  const handleReview = async (quality: number) => {
    if (!currentCard || reviewing) return

    try {
      setReviewing(true)
      await cardApi.review(currentCard.id, quality)
      setCompletedCount(prev => prev + 1)
      
      // 移动到下一张卡片
      if (currentIndex < cards.length - 1) {
        setCurrentIndex(prev => prev + 1)
        setShowAnswer(false)
      } else {
        // 完成所有复习
        Taro.showModal({
          title: '复习完成！',
          content: `今日已复习 ${completedCount + 1} 张卡片`,
          showCancel: false,
          confirmText: '返回',
          success: () => {
            Taro.navigateBack()
          }
        })
      }
    } catch (error) {
      console.error('复习失败:', error)
      Taro.showToast({ title: '复习失败', icon: 'error' })
    } finally {
      setReviewing(false)
    }
  }

  if (loading) {
    return (
      <View className='loading-page'>
        <View className='loading-spinner' />
        <Text className='loading-text'>加载中...</Text>
      </View>
    )
  }

  if (cards.length === 0) {
    return (
      <View className='empty-page'>
        <Text className='empty-icon'>🎉</Text>
        <Text className='empty-title'>太棒了！</Text>
        <Text className='empty-text'>今天没有需要复习的卡片</Text>
        <View className='back-btn' onClick={() => Taro.navigateBack()}>
          <Text>返回</Text>
        </View>
      </View>
    )
  }

  return (
    <View className='review-page'>
      {/* 进度条 */}
      <View className='progress-bar'>
        <View className='progress-info'>
          <Text className='progress-current'>{currentIndex + 1}</Text>
          <Text className='progress-total'>/ {cards.length}</Text>
        </View>
        <View className='progress-track'>
          <View 
            className='progress-fill' 
            style={{ width: `${((currentIndex + 1) / cards.length) * 100}%` }}
          />
        </View>
      </View>

      {/* 卡片区域 */}
      <View className='card-container'>
        <View className={`review-card ${showAnswer ? 'flipped' : ''}`}>
          {/* 正面 - 问题 */}
          <View className='card-face card-front'>
            <Text className='card-label'>问题</Text>
            <Text className='card-content'>{currentCard.front}</Text>
            {currentCard.category && (
              <View className='card-category' style={{ borderColor: currentCard.category.color }}>
                <View className='category-dot' style={{ backgroundColor: currentCard.category.color }} />
                <Text>{currentCard.category.name}</Text>
              </View>
            )}
          </View>
          
          {/* 背面 - 答案 */}
          {showAnswer && (
            <View className='card-face card-back'>
              <Text className='card-label'>答案</Text>
              <Text className='card-content'>{currentCard.back}</Text>
            </View>
          )}
        </View>
      </View>

      {/* 操作区域 */}
      <View className='action-area'>
        {!showAnswer ? (
          <View className='show-answer-btn' onClick={handleShowAnswer}>
            <Text>显示答案</Text>
          </View>
        ) : (
          <View className='quality-options'>
            <Text className='quality-title'>你对这张卡片的掌握程度？</Text>
            <View className='quality-grid'>
              {QUALITY_OPTIONS.map((option) => (
                <View
                  key={option.value}
                  className='quality-btn'
                  style={{ borderColor: option.color }}
                  onClick={() => handleReview(option.value)}
                >
                  <Text className='quality-value' style={{ color: option.color }}>
                    {option.value}
                  </Text>
                  <Text className='quality-label'>{option.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* 底部统计 */}
      <View className='review-stats'>
        <Text>已完成: {completedCount} 张</Text>
      </View>
    </View>
  )
}
