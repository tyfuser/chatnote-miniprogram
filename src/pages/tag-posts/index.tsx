/**
 * 标签帖子列表页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState, useCallback } from 'react'
import { View, Text, ScrollView } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { postApi } from '../../services/api'
import type { Post } from '../../types'
import './index.scss'

export default function TagPosts() {
  const router = useRouter()
  const tag = decodeURIComponent(router.params.tag || '')
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)

  const fetchPosts = useCallback(async (pageNum = 1, refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true)
      } else if (pageNum === 1) {
        setLoading(true)
      }

      const result = await postApi.getAll({
        page: pageNum,
        limit: 20,
        tag,
      })
      
      if (pageNum === 1) {
        setPosts(result.data)
      } else {
        setPosts(prev => [...prev, ...result.data])
      }
      
      setHasMore(result.data.length >= 20)
      setPage(pageNum)
    } catch (error) {
      console.error('获取帖子失败:', error)
      Taro.showToast({ title: '获取失败', icon: 'error' })
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [tag])

  useEffect(() => {
    if (tag) {
      Taro.setNavigationBarTitle({ title: `#${tag}` })
      fetchPosts(1)
    }
  }, [tag, fetchPosts])

  const handleRefresh = () => {
    fetchPosts(1, true)
  }

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchPosts(page + 1)
    }
  }

  const handleViewPost = (postId: string) => {
    Taro.navigateTo({ url: `/pages/post-detail/index?id=${postId}` })
  }

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
    if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`
    return `${date.getMonth() + 1}/${date.getDate()}`
  }

  return (
    <View className='tag-posts-page'>
      <View className='header'>
        <Text className='tag-name'>#{tag}</Text>
        <Text className='post-count'>{posts.length} 篇帖子</Text>
      </View>

      <ScrollView
        scrollY
        className='posts-list'
        refresherEnabled
        refresherTriggered={refreshing}
        onRefresherRefresh={handleRefresh}
        onScrollToLower={handleLoadMore}
      >
        {loading && posts.length === 0 ? (
          <View className='loading'>
            <Text>加载中...</Text>
          </View>
        ) : posts.length === 0 ? (
          <View className='empty-state'>
            <Text className='empty-icon'>📭</Text>
            <Text className='empty-text'>暂无相关帖子</Text>
          </View>
        ) : (
          <>
            {posts.map((post) => (
              <View 
                key={post.id} 
                className='post-card'
                onClick={() => handleViewPost(post.id)}
              >
                <View className='post-header'>
                  <View className='user-info'>
                    <View className='avatar'>
                      {post.user?.avatar ? (
                        <image src={post.user.avatar} className='avatar-img' />
                      ) : (
                        <Text className='avatar-placeholder'>
                          {post.user?.name?.slice(0, 1) || '?'}
                        </Text>
                      )}
                    </View>
                    <Text className='user-name'>{post.user?.name || '匿名用户'}</Text>
                  </View>
                  <Text className='post-time'>{formatDate(post.createdAt)}</Text>
                </View>

                <Text className='post-title'>{post.title}</Text>
                
                {post.content && (
                  <Text className='post-content'>
                    {post.content.slice(0, 100)}
                    {post.content.length > 100 ? '...' : ''}
                  </Text>
                )}

                <View className='post-footer'>
                  <View className='stats'>
                    <View className='stat-item'>
                      <Text>👀 {post.viewCount || 0}</Text>
                    </View>
                    <View className='stat-item'>
                      <Text>❤️ {post.likeCount || 0}</Text>
                    </View>
                    <View className='stat-item'>
                      <Text>💬 {post.comments?.length || 0}</Text>
                    </View>
                  </View>
                </View>
              </View>
            ))}
            {loading && <View className='loading-more'><Text>加载中...</Text></View>}
            {!hasMore && posts.length > 0 && <View className='no-more'><Text>没有更多了</Text></View>}
          </>
        )}
        <View className='safe-area-bottom' />
      </ScrollView>
    </View>
  )
}
