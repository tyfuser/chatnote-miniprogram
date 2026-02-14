/**
 * API 服务层 - 与后端 API 对接
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { get, getPaginated, post, put, del, patch, PaginatedResponse } from './request'
import type { 
  User, 
  Category, 
  Conversation, 
  Message,
  KnowledgeCard, 
  CardFolder,
  Post,
  GeneratedNote,
  DocumentTask,
} from '../types'

// ============================================================
// Auth API
// ============================================================

export const authApi = {
  // 微信登录
  wechatLogin: (code: string, userInfo?: { nickName?: string; avatarUrl?: string }, inviteCode?: string) =>
    post<{ user: User; token: string; isNewUser: boolean }>('/auth/wechat', { code, userInfo, inviteCode }),
  
  // 绑定微信
  bindWechat: (code: string) =>
    post<{ message: string; user: User }>('/auth/bindWechat', { code }),
  
  // 解绑微信
  unbindWechat: () =>
    post<{ message: string }>('/auth/unbindWechat'),
  
  // 获取当前用户
  getMe: () => get<User>('/auth/me'),
  
  // 更新个人资料
  updateProfile: (data: { name?: string; avatar?: string; bio?: string }) =>
    put<User>('/auth/me', data),
  
  // 获取 API 状态
  getApiStatus: () => get<{ 
    isBetaUser: boolean
    hasAssignment: boolean
    assignment?: {
      provider: string
      dailyUsage: number
      dailyLimit: number
    }
  }>('/auth/api-status'),
}

// ============================================================
// Category API
// ============================================================

export const categoryApi = {
  getAll: () => get<Category[]>('/categories'),
  
  getOne: (id: string) => get<Category>(`/categories/${id}`),
  
  create: (data: { name: string; color: string; description?: string; icon?: string }) =>
    post<Category>('/categories', data),
  
  update: (id: string, data: Partial<{ name: string; color: string; description: string; icon: string }>) =>
    put<Category>(`/categories/${id}`, data),
  
  delete: (id: string) => del(`/categories/${id}`),
}

// ============================================================
// Conversation API
// ============================================================

export const conversationApi = {
  getAll: (params?: { 
    page?: number
    limit?: number
    categoryId?: string
    platform?: string
    search?: string
    uncategorized?: boolean
  }) => getPaginated<Conversation>('/conversations', params),
  
  getOne: (id: string) => get<Conversation & { messages: Message[] }>(`/conversations/${id}`),
  
  update: (id: string, data: { title?: string; note?: string; categoryId?: string | null }) =>
    put<Conversation>(`/conversations/${id}`, data),
  
  delete: (id: string) => del(`/conversations/${id}`),
}

// ============================================================
// Card API
// ============================================================

export const cardApi = {
  getAll: (params?: { 
    page?: number
    limit?: number
    categoryId?: string
    folderId?: string
    unfiled?: boolean
    search?: string
  }) => getPaginated<KnowledgeCard>('/cards', params),
  
  getDue: (params?: { categoryId?: string; folderId?: string; limit?: number }) =>
    get<KnowledgeCard[]>('/cards/due', params),
  
  getStats: () => get<{ total: number; dueToday: number; reviewed: number; mastered: number }>('/cards/stats'),
  
  getOne: (id: string) => get<KnowledgeCard>(`/cards/${id}`),
  
  create: (data: { front: string; back: string; categoryId?: string; folderId?: string }) =>
    post<KnowledgeCard>('/cards', data),
  
  update: (id: string, data: { front?: string; back?: string; categoryId?: string | null; folderId?: string | null }) =>
    put<KnowledgeCard>(`/cards/${id}`, data),
  
  review: (id: string, quality: number) =>
    post<KnowledgeCard>(`/cards/${id}/review`, { quality }),
  
  delete: (id: string) => del(`/cards/${id}`),
}

// ============================================================
// Folder API
// ============================================================

export const folderApi = {
  getAll: (params?: { categoryId?: string }) =>
    get<CardFolder[]>('/folders', params),
  
  create: (data: { name: string; categoryId: string; color?: string; icon?: string }) =>
    post<CardFolder>('/folders', data),
  
  update: (id: string, data: { name?: string; color?: string; icon?: string; reviewStatus?: 'normal' | 'paused' | 'focused' }) =>
    put<CardFolder>(`/folders/${id}`, data),
  
  delete: (id: string) => del(`/folders/${id}`),
}

// ============================================================
// AI API
// ============================================================

export const aiApi = {
  getSessions: () => get<{ id: string; title: string; categoryIds: string[]; createdAt: string }[]>('/ai/sessions'),
  
  getSession: (id: string) => get<{ id: string; messages: { role: string; content: string; references?: unknown[] }[] }>(`/ai/sessions/${id}`),
  
  createSession: (categoryIds: string[], title?: string) =>
    post<{ id: string }>('/ai/sessions', { categoryIds, title }),
  
  // 非流式对话（小程序不支持 SSE，使用普通请求）
  chat: (sessionId: string, message: string, aiConfig?: { provider?: string; model?: string }) =>
    post<{ content: string; references?: unknown[]; messageId: string }>(`/ai/sessions/${sessionId}/chat`, { message, ...aiConfig }),
  
  deleteSession: (id: string) => del(`/ai/sessions/${id}`),
  
  clearSession: (id: string) => post(`/ai/sessions/${id}/clear`),
}

// ============================================================
// Generated Notes API
// ============================================================

export const generatedNoteApi = {
  getAll: (params?: { page?: number; limit?: number; categoryId?: string }) =>
    getPaginated<GeneratedNote>('/notes/generated', params),
  
  getOne: (id: string) => get<GeneratedNote>(`/notes/generated/${id}`),
  
  getLatestByCategory: (categoryId: string) =>
    get<GeneratedNote>(`/notes/generated/category/${categoryId}`),
  
  // 非流式生成（小程序不支持 SSE）
  generate: (categoryId: string, aiConfig?: { provider?: string; model?: string }) =>
    post<GeneratedNote>('/notes/generate', { categoryId, ...aiConfig }),
  
  update: (id: string, data: { markdown?: string }) =>
    put<GeneratedNote>(`/notes/generated/${id}`, data),
  
  delete: (id: string) => del(`/notes/generated/${id}`),
}

// ============================================================
// Post API (Community)
// ============================================================

export const postApi = {
  getAll: (params?: { page?: number; limit?: number; sort?: string; tag?: string }) =>
    getPaginated<Post>('/posts', params),
  
  getOne: (id: string) => get<Post>(`/posts/${id}`),
  
  getMy: (params?: { page?: number; limit?: number }) =>
    getPaginated<Post>('/posts/my', params),
  
  getFavorites: (params?: { page?: number; limit?: number }) =>
    getPaginated<Post>('/posts/favorites', params),
  
  getPopularTags: (limit?: number) =>
    get<{ name: string; count: number }[]>('/posts/tags/popular', { limit }),
  
  create: (data: {
    title: string
    content: string
    isPublic?: boolean
    allowFork?: boolean
    tags?: string[]
    noteIds?: string[]
    cardIds?: string[]
  }) => post<Post>('/posts', data),
  
  update: (id: string, data: Partial<{
    title: string
    content: string
    isPublic: boolean
    allowFork: boolean
    tags: string[]
  }>) => put<Post>(`/posts/${id}`, data),
  
  delete: (id: string) => del(`/posts/${id}`),
  
  toggleLike: (id: string) => post<{ liked: boolean; likeCount: number }>(`/posts/${id}/like`),
  
  toggleFavorite: (id: string) => post<{ favorited: boolean }>(`/posts/${id}/favorite`),
  
  addComment: (id: string, content: string, parentId?: string) =>
    post<{ id: string; content: string }>(`/posts/${id}/comments`, { content, parentId }),
  
  deleteComment: (postId: string, commentId: string) =>
    del(`/posts/${postId}/comments/${commentId}`),
}

// ============================================================
// Settings API
// ============================================================

export const settingsApi = {
  getAISettings: () => get<{ 
    provider?: string
    apiKey?: string  // 后端返回掩码后的密钥
    baseUrl?: string
    selectedModel?: string
    allowedModels?: string[]
    isBetaUser?: boolean
  }>('/settings/ai'),
  
  getFullAISettings: () => get<{
    provider?: string
    apiKey?: string
    baseUrl?: string
    selectedModel?: string
    allowedModels?: string[]
    isBetaUser?: boolean
  }>('/settings/ai/full'),
  
  updateAISettings: (data: {
    provider?: string
    apiKey?: string
    baseUrl?: string
    selectedModel?: string
  }) => put('/settings/ai', data),
  
  fetchModels: (data: {
    provider: string
    apiKey?: string
    baseUrl?: string
    useBetaKey?: boolean
    useOwnKey?: boolean
  }) => post<{ models: string[] }>('/settings/ai/models', data),
  
  deleteAISettings: () => del('/settings/ai'),
}

// ============================================================
// Document API
// ============================================================

import Taro from '@tarojs/taro'
import request from './request'

export const documentApi = {
  /**
   * 上传文档
   * 小程序文件上传使用 wx.uploadFile
   */
  upload: async (filePath: string, options: {
    categoryId?: string
    isBilingual?: boolean
    aiProvider?: string
    aiModel?: string
  } = {}) => {
    const token = Taro.getStorageSync('token')
    
    return new Promise((resolve, reject) => {
      Taro.uploadFile({
        url: `${request.BASE_URL}/document/upload`,
        filePath,
        name: 'file',
        formData: {
          ...(options.categoryId && { categoryId: options.categoryId }),
          ...(options.isBilingual !== undefined && { isBilingual: String(options.isBilingual) }),
          ...(options.aiProvider && { aiProvider: options.aiProvider }),
          ...(options.aiModel && { aiModel: options.aiModel }),
        },
        header: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
        success: (res) => {
          // 200 和 201 都是成功状态码
          if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
              const data = JSON.parse(res.data)
              if (data.success) {
                resolve(data.data)
              } else {
                reject(new Error(data.error || '上传失败'))
              }
            } catch {
              // 如果返回不是 JSON，但状态码成功，也认为成功
              resolve({ message: '上传成功' })
            }
          } else {
            reject(new Error(`上传失败: ${res.statusCode}`))
          }
        },
        fail: (err) => {
          reject(new Error(err.errMsg || '上传失败'))
        },
      })
    })
  },
  
  /**
   * 获取任务列表
   * 后端使用 sendPaginated，返回 { data: [], meta: { page, limit, total } }
   */
  getTasks: (params?: { page?: number; limit?: number; status?: string }) =>
    getPaginated<DocumentTask>('/document/tasks', params),
  
  /**
   * 获取单个任务
   */
  getTask: async (taskId: string): Promise<DocumentTask> => {
    const result = await get<DocumentTask>(`/document/tasks/${taskId}`)
    return result
  },
  
  /**
   * 取消任务
   */
  cancelTask: (taskId: string) =>
    post(`/document/tasks/${taskId}/cancel`),
  
  /**
   * 重试任务
   */
  retryTask: (taskId: string) =>
    post(`/document/tasks/${taskId}/retry`),
  
  /**
   * 删除任务
   */
  deleteTask: (taskId: string) =>
    del(`/document/tasks/${taskId}`),
}

// ============================================================
// Search API
// ============================================================

export const searchApi = {
  search: (params: { q: string; type?: string; page?: number; limit?: number }) =>
    get<{ results: unknown[]; pagination: { total: number } }>('/search', params),
  
  getSuggestions: (q: string) =>
    get<string[]>('/search/suggestions', { q }),
}

// ============================================================
// Stats API
// ============================================================

export const statsApi = {
  getUserStats: () => get<{
    conversations: number
    cards: number
    categories: number
    posts: number
    reviewedToday: number
  }>('/stats'),
}
