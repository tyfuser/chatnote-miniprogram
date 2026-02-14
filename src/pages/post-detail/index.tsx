/**
 * 帖子详情页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState } from 'react'
import { View, Text, ScrollView, Image, Input } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { postApi } from '../../services/api'
import type { Post, PostComment } from '../../types'
import './index.scss'

export default function PostDetail() {
  const router = useRouter()
  const { id } = router.params
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(true)
  const [commentText, setCommentText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (id) {
      fetchPost()
    }
  }, [id])

  const fetchPost = async () => {
    try {
      setLoading(true)
      const data = await postApi.getOne(id!)
      setPost(data)
    } catch (error) {
      console.error('获取帖子失败:', error)
      Taro.showToast({ title: '获取失败', icon: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const handleLike = async () => {
    if (!post) return
    try {
      const result = await postApi.toggleLike(post.id)
      setPost(prev => prev ? {
        ...prev,
        isLiked: result.liked,
        likeCount: result.likeCount,
      } : null)
    } catch (error) {
      console.error('点赞失败:', error)
    }
  }

  const handleFavorite = async () => {
    if (!post) return
    try {
      const result = await postApi.toggleFavorite(post.id)
      setPost(prev => prev ? { ...prev, isFavorited: result.favorited } : null)
      Taro.showToast({ 
        title: result.favorited ? '已收藏' : '已取消收藏', 
        icon: 'success' 
      })
    } catch (error) {
      console.error('收藏失败:', error)
    }
  }

  const handleComment = async () => {
    if (!commentText.trim() || !post || submitting) return

    try {
      setSubmitting(true)
      
      // 内容安全检查（调用微信内容安全 API）
      const securityResult = await Taro.cloud?.callFunction?.({
        name: 'msgSecCheck',
        data: { content: commentText.trim() }
      }).catch(() => null)
      
      if (securityResult && !securityResult.result?.safe) {
        Taro.showToast({ title: '内容包含敏感信息', icon: 'error' })
        return
      }

      await postApi.addComment(post.id, commentText.trim())
      setCommentText('')
      fetchPost() // 刷新评论
      Taro.showToast({ title: '评论成功', icon: 'success' })
    } catch (error) {
      console.error('评论失败:', error)
      Taro.showToast({ title: '评论失败', icon: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  const formatDate = (dateStr: string): string => {
    return new Date(dateStr).toLocaleString('zh-CN')
  }

  if (loading) {
    return (
      <View className='loading-page'>
        <Text>加载中...</Text>
      </View>
    )
  }

  if (!post) {
    return (
      <View className='error-page'>
        <Text className='error-icon'>😕</Text>
        <Text className='error-text'>帖子不存在</Text>
      </View>
    )
  }

  return (
    <View className='detail-page'>
      <ScrollView scrollY className='detail-content'>
        {/* 用户信息 */}
        <View className='post-header'>
          <View className='user-info'>
            {post.user.avatar ? (
              <Image className='user-avatar' src={post.user.avatar} />
            ) : (
              <View className='user-avatar placeholder'>
                <Text>{post.user.name[0]}</Text>
              </View>
            )}
            <View className='user-meta'>
              <Text className='user-name'>{post.user.name}</Text>
              <Text className='post-time'>{formatDate(post.createdAt)}</Text>
            </View>
          </View>
        </View>

        {/* 帖子内容 */}
        <View className='post-body'>
          <Text className='post-title'>{post.title}</Text>
          <Text className='post-content'>{post.content}</Text>
        </View>

        {/* 标签 */}
        {post.tags && post.tags.length > 0 && (
          <View className='post-tags'>
            {post.tags.map((tag, i) => (
              <View key={i} className='post-tag'>
                <Text>#{tag.name}</Text>
              </View>
            ))}
          </View>
        )}

        {/* 嵌入的笔记/卡片 */}
        {post.embeddedNotes && post.embeddedNotes.length > 0 && (
          <View className='embedded-section'>
            <Text className='section-title'>📝 相关笔记</Text>
            {post.embeddedNotes.map((item, i) => (
              <View key={i} className='embedded-item'>
                <Text className='embedded-name'>{item.generatedNote.categoryName}</Text>
              </View>
            ))}
          </View>
        )}

        {post.embeddedCards && post.embeddedCards.length > 0 && (
          <View className='embedded-section'>
            <Text className='section-title'>🎴 相关卡片</Text>
            {post.embeddedCards.map((item, i) => (
              <View key={i} className='embedded-item card'>
                <Text className='card-front'>{item.card.front}</Text>
              </View>
            ))}
          </View>
        )}

        {/* 统计 */}
        <View className='post-stats'>
          <View className='stat-item'>
            <Text className='stat-icon'>👁</Text>
            <Text className='stat-value'>{post.viewCount} 次浏览</Text>
          </View>
          <View className='stat-item'>
            <Text className='stat-icon'>❤️</Text>
            <Text className='stat-value'>{post.likeCount} 次点赞</Text>
          </View>
          <View className='stat-item'>
            <Text className='stat-icon'>🔄</Text>
            <Text className='stat-value'>{post.forkCount} 次复制</Text>
          </View>
        </View>

        {/* 评论区 */}
        <View className='comments-section'>
          <Text className='section-title'>💬 评论 ({post.comments?.length || 0})</Text>
          {post.comments && post.comments.length > 0 ? (
            <View className='comments-list'>
              {post.comments.map((comment: PostComment) => (
                <View key={comment.id} className='comment-item'>
                  <View className='comment-header'>
                    {comment.user.avatar ? (
                      <Image className='comment-avatar' src={comment.user.avatar} />
                    ) : (
                      <View className='comment-avatar placeholder'>
                        <Text>{comment.user.name[0]}</Text>
                      </View>
                    )}
                    <View className='comment-meta'>
                      <Text className='comment-name'>{comment.user.name}</Text>
                      <Text className='comment-time'>{formatDate(comment.createdAt)}</Text>
                    </View>
                  </View>
                  <Text className='comment-content'>{comment.content}</Text>
                </View>
              ))}
            </View>
          ) : (
            <View className='no-comments'>
              <Text>暂无评论，来说点什么吧</Text>
            </View>
          )}
        </View>

        <View className='scroll-padding' />
      </ScrollView>

      {/* 底部操作栏 */}
      <View className='action-bar'>
        <View className='comment-input-container'>
          <Input
            className='comment-input'
            placeholder='写评论...'
            value={commentText}
            onInput={(e) => setCommentText(e.detail.value)}
            onConfirm={handleComment}
          />
          <View 
            className={`send-btn ${(!commentText.trim() || submitting) ? 'disabled' : ''}`}
            onClick={handleComment}
          >
            <Text>发送</Text>
          </View>
        </View>
        <View className='action-btns'>
          <View className={`action-btn ${post.isLiked ? 'active' : ''}`} onClick={handleLike}>
            <Text className='btn-icon'>{post.isLiked ? '❤️' : '🤍'}</Text>
          </View>
          <View className={`action-btn ${post.isFavorited ? 'active' : ''}`} onClick={handleFavorite}>
            <Text className='btn-icon'>{post.isFavorited ? '⭐' : '☆'}</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
