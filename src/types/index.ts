/**
 * 类型定义
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

// 用户
export interface User {
  id: string
  email: string
  name: string
  avatar?: string
  bio?: string
  isBetaUser?: boolean
  allowedModels?: string[]
  createdAt: string
  lastSyncAt?: string
  _count?: {
    conversations: number
    cards: number
    categories: number
  }
}

// 分区
export interface Category {
  id: string
  name: string
  color: string
  description?: string
  icon?: string
  createdAt: string
  updatedAt: string
  _count?: {
    conversations: number
    cards: number
  }
}

// 对话
export interface Conversation {
  id: string
  externalId?: string
  platform: string
  title: string
  note?: string
  isMeaningful: boolean
  annotation?: string
  categoryId?: string
  category?: Category
  createdAt: string
  updatedAt: string
  syncedAt?: string
  _count?: {
    messages: number
  }
}

// 消息
export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  conversationId: string
  timestamp: string
  parts?: unknown[]
  isExcluded: boolean
}

// 知识卡片
export interface KnowledgeCard {
  id: string
  front: string
  back: string
  categoryId?: string
  category?: Category
  folderId?: string
  folder?: CardFolder
  reviewCount: number
  easeFactor: number
  interval: number
  nextReviewAt?: string
  lastReviewedAt?: string
  sourceType?: string
  sourceId?: string
  createdAt: string
  updatedAt: string
}

// 卡片文件夹
export interface CardFolder {
  id: string
  name: string
  color?: string
  icon?: string
  categoryId: string
  reviewStatus: 'normal' | 'paused' | 'focused'
  order: number
  createdAt: string
  updatedAt: string
  _count?: {
    cards: number
  }
}

// 生成的笔记
export interface GeneratedNote {
  id: string
  categoryId: string
  categoryName: string
  markdown: string
  conversationCount: number
  provider: string
  model: string
  category?: Category
  createdAt: string
  updatedAt: string
}

// 社区帖子
export interface Post {
  id: string
  title: string
  content: string
  isPublic: boolean
  allowFork: boolean
  viewCount: number
  likeCount: number
  forkCount: number
  userId: string
  user: {
    id: string
    name: string
    avatar?: string
  }
  tags: { name: string }[]
  embeddedNotes?: { generatedNote: GeneratedNote }[]
  embeddedCards?: { card: KnowledgeCard }[]
  comments?: PostComment[]
  isLiked?: boolean
  isFavorited?: boolean
  createdAt: string
  updatedAt: string
}

// 帖子评论
export interface PostComment {
  id: string
  content: string
  userId: string
  user: {
    id: string
    name: string
    avatar?: string
  }
  parentId?: string
  replies?: PostComment[]
  createdAt: string
  updatedAt: string
}

// AI 会话
export interface AISession {
  id: string
  title?: string
  categoryIds: string[]
  createdAt: string
  updatedAt: string
}

// AI 消息
export interface AIMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  references?: {
    conversationId: string
    conversationTitle: string
    snippet: string
  }[]
  createdAt: string
}

// 文档任务
export interface DocumentTask {
  id: string
  fileName: string
  fileType: string
  fileSize?: number
  totalPages: number
  currentPage: number
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'
  error?: string
  conversationId?: string
  categoryId?: string
  aiProvider?: string
  aiModel?: string
  isBilingual: boolean
  createdAt: string
  updatedAt: string
  completedAt?: string
}

// 分页信息
export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

// API 响应
export interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}
