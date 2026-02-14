/**
 * AI 设置页面 - 配置 API 密钥
 * 与 Web 前端保持一致
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect, useState } from 'react'
import { View, Text, Input, Picker, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { settingsApi, authApi } from '../../services/api'
import './index.scss'

// 与 Web 前端保持一致的服务商列表
const AI_PROVIDERS = [
  { id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1' },
  { id: 'google', name: 'Google Gemini', baseUrl: '' },
  { id: 'anthropic', name: 'Anthropic Claude', baseUrl: 'https://api.anthropic.com' },
  { id: 'deepseek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com' },
  { id: 'qwen', name: '通义千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1' },
  { id: 'zhipu', name: '智谱 AI', baseUrl: 'https://open.bigmodel.cn/api/paas/v4' },
  { id: 'custom', name: '自定义 (OpenAI 兼容)', baseUrl: '' },
]

interface AISettings {
  provider: string
  apiKey: string
  baseUrl?: string
  selectedModel?: string
  allowedModels?: string[]
  isBetaUser?: boolean
}

interface AIModel {
  id: string
  name: string
}

export default function AISettings() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [fetchingModels, setFetchingModels] = useState(false)
  const [showApiKey, setShowApiKey] = useState(false)
  
  // AI 设置（与 Web 前端一致）
  const [aiSettings, setAiSettings] = useState<AISettings>({
    provider: '',
    apiKey: '',
    baseUrl: '',
    selectedModel: '',
  })
  const [models, setModels] = useState<AIModel[]>([])
  
  // API 状态
  const [apiStatus, setApiStatus] = useState<{
    isBetaUser: boolean
    hasAssignment: boolean
    assignment?: {
      provider: string
      dailyUsage: number
      dailyLimit: number
    }
  } | null>(null)

  useEffect(() => {
    fetchSettings()
    fetchApiStatus()
  }, [])

  const fetchSettings = async () => {
    try {
      const data = await settingsApi.getAISettings() as any
      if (data) {
        // 后端返回掩码后的 apiKey（如 "sk-...xxxx"），如果有值则表示已配置
        const hasKey = data.apiKey && data.apiKey.length > 0
        setAiSettings({
          provider: data.provider || '',
          apiKey: hasKey ? data.apiKey : '', // 显示掩码后的密钥
          baseUrl: data.baseUrl || '',
          selectedModel: data.selectedModel || '',
          allowedModels: data.allowedModels,
          isBetaUser: data.isBetaUser,
        })
      }
    } catch (error) {
      console.error('获取设置失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchApiStatus = async () => {
    try {
      const data = await authApi.getApiStatus()
      setApiStatus(data)
    } catch (error) {
      console.error('获取 API 状态失败:', error)
    }
  }

  const handleProviderChange = (e: { detail: { value: number } }) => {
    const providerInfo = AI_PROVIDERS[e.detail.value]
    setAiSettings(prev => ({
      ...prev,
      provider: providerInfo.id,
      baseUrl: providerInfo.baseUrl,
    }))
    setModels([])
  }

  const handleFetchModels = async () => {
    const isMaskedKey = aiSettings.apiKey?.includes('*') || aiSettings.apiKey?.includes('...')
    const hasPlatformKey = apiStatus?.hasAssignment
    
    // 必须有密钥来源：新输入的、已保存的（掩码）、或平台分配的
    if (!aiSettings.apiKey && !hasPlatformKey) {
      Taro.showToast({ title: '请先输入 API 密钥', icon: 'none' })
      return
    }

    if (!aiSettings.provider) {
      Taro.showToast({ title: '请先选择服务商', icon: 'none' })
      return
    }

    setFetchingModels(true)
    try {
      const result = await settingsApi.fetchModels({
        provider: aiSettings.provider,
        apiKey: isMaskedKey ? undefined : aiSettings.apiKey || undefined,
        baseUrl: aiSettings.baseUrl || undefined,
        // 使用已保存的密钥（掩码显示）
        useOwnKey: isMaskedKey,
        // 使用平台分配的密钥
        useBetaKey: !aiSettings.apiKey && hasPlatformKey,
      })
      
      const modelList = result.models || []
      setModels(modelList.map((m: string | AIModel) => 
        typeof m === 'string' ? { id: m, name: m } : m
      ))
      
      if (modelList.length > 0) {
        Taro.showToast({ title: `获取到 ${modelList.length} 个模型`, icon: 'success' })
      } else {
        Taro.showToast({ title: '未获取到模型', icon: 'none' })
      }
    } catch (error) {
      console.error('获取模型失败:', error)
      Taro.showToast({ title: '获取模型失败', icon: 'error' })
    } finally {
      setFetchingModels(false)
    }
  }

  const handleModelChange = (e: { detail: { value: number } }) => {
    setAiSettings(prev => ({
      ...prev,
      selectedModel: models[e.detail.value]?.id || '',
    }))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const isMaskedKey = aiSettings.apiKey?.includes('*')
      await settingsApi.updateAISettings({
        provider: aiSettings.provider || undefined,
        apiKey: isMaskedKey ? undefined : aiSettings.apiKey || undefined,
        baseUrl: aiSettings.baseUrl || undefined,
        selectedModel: aiSettings.selectedModel || undefined,
      })
      
      Taro.showToast({ title: '保存成功', icon: 'success' })
      // 重新加载设置
      fetchSettings()
    } catch (error) {
      console.error('保存失败:', error)
      Taro.showToast({ title: '保存失败', icon: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const handleClearSettings = () => {
    Taro.showModal({
      title: '清除设置',
      content: '确定要清除 AI 设置吗？',
      confirmColor: '#E74C3C',
      success: async (res) => {
        if (res.confirm) {
          try {
            await settingsApi.deleteAISettings()
            setAiSettings({
              provider: '',
              apiKey: '',
              baseUrl: '',
              selectedModel: '',
            })
            setModels([])
            Taro.showToast({ title: '已清除', icon: 'success' })
          } catch (error) {
            Taro.showToast({ title: '清除失败', icon: 'error' })
          }
        }
      }
    })
  }

  if (loading) {
    return (
      <View className='ai-settings-page'>
        <View className='loading'>
          <Text>加载中...</Text>
        </View>
      </View>
    )
  }

  return (
    <View className='ai-settings-page'>
      {/* 内测用户状态 */}
      {apiStatus && (
        <View className='beta-status'>
          <View className='status-header'>
            <Text className='status-title'>账户状态</Text>
          </View>
          <View className='status-content'>
            <View className='status-row'>
              <Text className='status-label'>内测用户</Text>
              <Text className={`status-value ${apiStatus.isBetaUser ? 'active' : ''}`}>
                {apiStatus.isBetaUser ? '是' : '否'}
              </Text>
            </View>
            <View className='status-row'>
              <Text className='status-label'>平台密钥</Text>
              <Text className={`status-value ${apiStatus.hasAssignment ? 'active' : ''}`}>
                {apiStatus.hasAssignment ? '已分配' : '未分配'}
              </Text>
            </View>
            {apiStatus.hasAssignment && apiStatus.assignment && (
              <View className='status-row'>
                <Text className='status-label'>今日配额</Text>
                <Text className='status-value'>
                  {apiStatus.assignment.dailyUsage} / {apiStatus.assignment.dailyLimit}
                </Text>
              </View>
            )}
          </View>
          {apiStatus.hasAssignment && (
            <View className='status-hint'>
              <Text>已分配平台密钥（{apiStatus.assignment?.provider}），可直接使用 AI 功能</Text>
            </View>
          )}
        </View>
      )}

      {/* AI 配置 */}
      <View className='config-section'>
        <View className='section-header'>
          <Text className='section-title'>AI 设置</Text>
          <Text className='section-hint'>配置 AI 服务以启用思维导图生成功能</Text>
        </View>

        <View className='form-card'>
          {/* 服务商 */}
          <View className='form-item'>
            <Text className='form-label'>AI 服务商</Text>
            <Picker
              mode='selector'
              range={AI_PROVIDERS.map(p => p.name)}
              value={Math.max(0, AI_PROVIDERS.findIndex(p => p.id === aiSettings.provider))}
              onChange={handleProviderChange}
            >
              <View className='picker-value'>
                <Text>{AI_PROVIDERS.find(p => p.id === aiSettings.provider)?.name || '请选择...'}</Text>
                <Text className='arrow'>▼</Text>
              </View>
            </Picker>
          </View>

          {/* API 密钥 */}
          <View className='form-item'>
            <Text className='form-label'>API 密钥</Text>
            <View className='input-with-toggle'>
              <Input
                className='form-input flex-1'
                placeholder='sk-...'
                value={aiSettings.apiKey}
                onFocus={() => {
                  // 如果是掩码密钥，点击时清空以便输入新密钥
                  if (aiSettings.apiKey?.includes('*') || aiSettings.apiKey?.includes('...')) {
                    setAiSettings(prev => ({ ...prev, apiKey: '' }))
                  }
                }}
                onInput={(e) => setAiSettings(prev => ({ ...prev, apiKey: e.detail.value }))}
                password={!showApiKey}
              />
              <View className='toggle-btn' onClick={() => setShowApiKey(!showApiKey)}>
                <Text>{showApiKey ? '隐藏' : '显示'}</Text>
              </View>
            </View>
            {aiSettings.apiKey && (aiSettings.apiKey.includes('*') || aiSettings.apiKey.includes('...')) && (
              <Text className='form-hint'>点击输入框可替换为新密钥</Text>
            )}
          </View>

          {/* Base URL - 仅自定义时显示 */}
          {aiSettings.provider === 'custom' && (
            <View className='form-item'>
              <Text className='form-label'>API 基础 URL</Text>
              <Input
                className='form-input'
                placeholder='https://api.example.com/v1'
                value={aiSettings.baseUrl || ''}
                onInput={(e) => setAiSettings(prev => ({ ...prev, baseUrl: e.detail.value }))}
              />
            </View>
          )}

          {/* 获取模型 */}
          <View className='form-item'>
            <Text className='form-label'>模型</Text>
            <View className='model-row'>
              <Picker
                mode='selector'
                range={models.length > 0 ? models.map(m => m.name) : ['点击右侧按钮获取模型']}
                value={Math.max(0, models.findIndex(m => m.id === aiSettings.selectedModel))}
                onChange={handleModelChange}
                disabled={models.length === 0}
              >
                <View className='picker-value flex-1'>
                  <Text>
                    {aiSettings.selectedModel 
                      ? (models.find(m => m.id === aiSettings.selectedModel)?.name || aiSettings.selectedModel)
                      : (models.length > 0 ? '请选择模型...' : '点击获取模型')
                    }
                  </Text>
                  <Text className='arrow'>▼</Text>
                </View>
              </Picker>
              <View 
                className={`refresh-btn ${fetchingModels ? 'loading' : ''}`}
                onClick={handleFetchModels}
              >
                <Text>{fetchingModels ? '...' : '↻'}</Text>
              </View>
            </View>
          </View>

          {/* 限制提示 */}
          {aiSettings.allowedModels && aiSettings.allowedModels.length > 0 && aiSettings.apiKey?.includes('*') && (
            <View className='form-hint warning'>
              <Text>管理员限制：您只能使用 {aiSettings.allowedModels.length} 个指定模型。如需使用其他模型，请输入您自己的 API 密钥。</Text>
            </View>
          )}
        </View>
      </View>

      {/* 操作按钮 */}
      <View className='action-section'>
        <View className='action-row'>
          <Text className='clear-btn' onClick={handleClearSettings}>清除设置</Text>
          <Button 
            className='save-btn'
            onClick={handleSave}
            loading={saving}
            disabled={saving}
          >
            {saving ? '保存中...' : '保存 AI 设置'}
          </Button>
        </View>
      </View>

      {/* 帮助信息 */}
      <View className='help-section'>
        <Text className='help-title'>获取 API 密钥</Text>
        <View className='help-links'>
          <Text className='help-link'>OpenAI: platform.openai.com</Text>
          <Text className='help-link'>Claude: console.anthropic.com</Text>
          <Text className='help-link'>DeepSeek: platform.deepseek.com</Text>
          <Text className='help-link'>通义千问: dashscope.console.aliyun.com</Text>
          <Text className='help-link'>智谱 AI: open.bigmodel.cn</Text>
        </View>
      </View>
    </View>
  )
}
