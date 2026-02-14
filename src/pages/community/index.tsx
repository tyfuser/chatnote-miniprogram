/**
 * 社区页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState, useCallback } from 'react'
import { View, Text, ScrollView, Image } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import { postApi } from '../../services/api'
import type { Post } from '../../types'
import './index.scss'

type SortType = 'latest' | 'popular'

export default function Community() {
  const [posts, setPosts] = useState<Post[]>([])
  const [popularTags, setPopularTags] = useState<{ name: string; count: number }[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  const [sortType, setSortType] = useState<SortType>('latest')
  const [selectedTag, setSelectedTag] = useState<string>('')

  useEffect(() => {
    fetchPopularTags()
  }, [])

  useDidShow(() => {
    handleRefresh()
  })

  const fetchPopularTags = async () => {
    try {
      const data = await postApi.getPopularTags(10)
      setPopularTags(data)
    } catch (error) {
      console.error('获取热门标签失败:', error)
    }
  }

  const fetchPosts = useCallback(async (pageNum = 1, refresh = false) => {
    try {
      if (refresh) {
        setRefreshing(true)
      } else if (pageNum === 1) {
        setLoading(true)
      }

      const params: Record<string, unknown> = {
        page: pageNum,
        limit: 20,
        sort: sortType,
      }

      if (selectedTag) {
        params.tag = selectedTag
      }

      const result = await postApi.getAll(params)
      
      if (pageNum === 1) {
        setPosts(result.data)
      } else {
        setPosts(prev => [...prev, ...result.data])
      }
      
      setHasMore(result.data.length >= 20)
      setPage(pageNum)
    } catch (error) {
      console.error('获取帖子失败:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [sortType, selectedTag])

  useEffect(() => {
    fetchPosts(1)
  }, [sortType, selectedTag])

  const handleRefresh = () => {
    fetchPosts(1, true)
    fetchPopularTags()
  }

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      fetchPosts(page + 1)
    }
  }

  const navigateToDetail = (id: string) => {
    Taro.navigateTo({ url: `/pages/post-detail/index?id=${id}` })
  }

  const navigateToCreate = () => {
    Taro.navigateTo({ url: '/pages/post-create/index' })
  }

  const navigateToTag = (tagName: string) => {
    Taro.navigateTo({ url: `/pages/tag-posts/index?tag=${encodeURIComponent(tagName)}` })
  }

  const handleLike = async (e: Event, post: Post) => {
    e.stopPropagation()
    try {
      const result = await postApi.toggleLike(post.id)
      setPosts(prev => prev.map(p => 
        p.id === post.id 
          ? { ...p, isLiked: result.liked, likeCount: result.likeCount }
          : p
      ))
    } catch (error) {
      console.error('点赞失败:', error)
    }
  }

  const formatCount = (count: number): string => {
    if (count >= 10000) return `${(count / 10000).toFixed(1)}w`
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k`
    return String(count)
  }

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
    if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`
    
    return `${date.getMonth() + 1}/${date.getDate()}`
  }

  return (
    <View className='community-page'>
      {/* 顶部导航 */}
      <View className='top-nav'>
        <View className='sort-tabs'>
          <View 
            className={`tab-item ${sortType === 'latest' ? 'active' : ''}`}
            onClick={() => setSortType('latest')}
          >
            <Text>最新</Text>
          </View>
          <View 
            className={`tab-item ${sortType === 'popular' ? 'active' : ''}`}
            onClick={() => setSortType('popular')}
          >
            <Text>热门</Text>
          </View>
        </View>
      </View>

      {/* 热门标签 */}
      {popularTags.length > 0 && (
        <ScrollView scrollX className='tags-scroll'>
          <View className='tags-container'>
            <View 
              className={`tag-item ${selectedTag === '' ? 'active' : ''}`}
              onClick={() => setSelectedTag('')}
            >
              <Text>全部</Text>
            </View>
            {popularTags.map(tag => (
              <View 
                key={tag.name}
                className={`tag-item ${selectedTag === tag.name ? 'active' : ''}`}
                onClick={() => setSelectedTag(tag.name)}
              >
                <Text>#{tag.name}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {/* 帖子列表 */}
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
            <Text className='empty-icon'>👥</Text>
            <Text className='empty-text'>暂无帖子</Text>
            <Text className='empty-hint'>成为第一个分享的人吧</Text>
            <View className='empty-btn' onClick={navigateToCreate}>
              <Text>✏️ 发布帖子</Text>
            </View>
          </View>
        ) : (
          <>
            {posts.map(post => (
              <View 
                key={post.id} 
                className='post-card'
                onClick={() => navigateToDetail(post.id)}
              >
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
                <View className='post-content'>
                  <Text className='post-title'>{post.title}</Text>
                  {post.content && (
                    <Text className='post-preview'>
                      {post.content.replace(/[#*`\[\]]/g, '').slice(0, 100)}
                    </Text>
                  )}
                </View>

                {/* 标签 */}
                {post.tags && post.tags.length > 0 && (
                  <View className='post-tags'>
                    {post.tags.slice(0, 3).map((tag, i) => (
                      <View 
                        key={i} 
                        className='post-tag'
                        onClick={(e) => { e.stopPropagation(); navigateToTag(tag.name); }}
                      >
                        <Text>#{tag.name}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* 底部操作 */}
                <View className='post-footer'>
                  <View className='stat-item'>
                    <Text className='stat-icon'>👁</Text>
                    <Text className='stat-value'>{formatCount(post.viewCount)}</Text>
                  </View>
                  <View 
                    className={`stat-item like ${post.isLiked ? 'liked' : ''}`}
                    onClick={(e) => handleLike(e as unknown as Event, post)}
                  >
                    <Text className='stat-icon'>{post.isLiked ? '❤️' : '🤍'}</Text>
                    <Text className='stat-value'>{formatCount(post.likeCount)}</Text>
                  </View>
                  <View className='stat-item'>
                    <Text className='stat-icon'>💬</Text>
                    <Text className='stat-value'>{post.comments?.length || 0}</Text>
                  </View>
                  <View className='stat-item'>
                    <Text className='stat-icon'>🔄</Text>
                    <Text className='stat-value'>{formatCount(post.forkCount)}</Text>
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

      {/* 发帖按钮 */}
      <View className='fab' onClick={navigateToCreate}>
        <Text>✏️</Text>
      </View>
    </View>
  )
}
