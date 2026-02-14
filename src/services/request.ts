/**
 * 网络请求封装
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import Taro from '@tarojs/taro'

// API 基础地址（本地开发）
const BASE_URL = 'http://localhost:3001/api'

// 请求配置类型
interface RequestConfig {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  data?: Record<string, unknown>
  header?: Record<string, string>
  timeout?: number
}

// 响应类型
interface ApiResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
  meta?: {
    page?: number
    limit?: number
    total?: number
    totalPages?: number
  }
}

// 分页响应类型
export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
  }
}

/**
 * 统一请求函数
 */
export async function request<T = unknown>(config: RequestConfig): Promise<T> {
  const token = Taro.getStorageSync('token')
  
  const defaultHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  
  if (token) {
    defaultHeaders['Authorization'] = `Bearer ${token}`
  }

  try {
    const response = await Taro.request({
      url: BASE_URL + config.url,
      method: config.method || 'GET',
      data: config.data,
      header: {
        ...defaultHeaders,
        ...config.header,
      },
      timeout: config.timeout || 30000,
    })

    // 处理 HTTP 状态码
    if (response.statusCode === 401) {
      // 未授权，清除 token 并跳转登录
      Taro.removeStorageSync('token')
      Taro.navigateTo({ url: '/pages/auth/index' })
      throw new Error('请先登录')
    }

    if (response.statusCode >= 400) {
      const errorData = response.data as ApiResponse
      throw new Error(errorData.error || `请求失败: ${response.statusCode}`)
    }

    const result = response.data as ApiResponse<T>
    
    if (!result.success) {
      throw new Error(result.error || '请求失败')
    }

    return result.data as T
  } catch (error) {
    console.error('[Request Error]', config.url, error)
    throw error
  }
}

/**
 * GET 请求
 */
export function get<T = unknown>(url: string, params?: Record<string, unknown>): Promise<T> {
  let queryString = ''
  if (params) {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value))
      }
    })
    queryString = searchParams.toString()
    if (queryString) {
      url += `?${queryString}`
    }
  }
  return request<T>({ url, method: 'GET' })
}

/**
 * 分页 GET 请求 - 返回 { data, pagination } 格式
 */
export async function getPaginated<T>(url: string, params?: Record<string, unknown>): Promise<PaginatedResponse<T>> {
  const token = Taro.getStorageSync('token')
  
  let queryString = ''
  if (params) {
    const searchParams = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value))
      }
    })
    queryString = searchParams.toString()
    if (queryString) {
      url += `?${queryString}`
    }
  }

  const response = await Taro.request({
    url: BASE_URL + url,
    method: 'GET',
    header: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
    },
  })

  if (response.statusCode === 401) {
    Taro.removeStorageSync('token')
    Taro.navigateTo({ url: '/pages/auth/index' })
    throw new Error('请先登录')
  }

  if (response.statusCode >= 400) {
    const errorData = response.data as ApiResponse
    throw new Error(errorData.error || `请求失败: ${response.statusCode}`)
  }

  const result = response.data as ApiResponse<T[]>
  
  if (!result.success) {
    throw new Error(result.error || '请求失败')
  }

  return {
    data: result.data || [],
    pagination: {
      page: result.meta?.page || 1,
      limit: result.meta?.limit || 20,
      total: result.meta?.total || 0,
    }
  }
}

/**
 * POST 请求
 */
export function post<T = unknown>(url: string, data?: Record<string, unknown>): Promise<T> {
  return request<T>({ url, method: 'POST', data })
}

/**
 * PUT 请求
 */
export function put<T = unknown>(url: string, data?: Record<string, unknown>): Promise<T> {
  return request<T>({ url, method: 'PUT', data })
}

/**
 * DELETE 请求
 */
export function del<T = unknown>(url: string): Promise<T> {
  return request<T>({ url, method: 'DELETE' })
}

/**
 * PATCH 请求
 */
export function patch<T = unknown>(url: string, data?: Record<string, unknown>): Promise<T> {
  return request<T>({ url, method: 'PATCH', data })
}

export default {
  request,
  get,
  getPaginated,
  post,
  put,
  del,
  patch,
  BASE_URL,
}
