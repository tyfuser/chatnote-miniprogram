/**
 * 内容安全检查工具
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import Taro from '@tarojs/taro'

/**
 * 检查文本内容是否安全
 * 需要在小程序云函数中配置 msgSecCheck
 * 
 * @param content 要检查的文本内容
 * @returns 是否安全
 */
export async function checkTextSecurity(content: string): Promise<boolean> {
  if (!content || content.trim().length === 0) {
    return true
  }

  try {
    // 调用微信内容安全检查接口
    // 需要在小程序云开发中创建云函数 msgSecCheck
    const result = await Taro.cloud?.callFunction?.({
      name: 'msgSecCheck',
      data: { content: content.trim() }
    })

    if (result && result.result) {
      const { errCode, errMsg } = result.result as { errCode?: number; errMsg?: string }
      
      // errCode 为 0 表示内容安全
      if (errCode === 0) {
        return true
      }
      
      // errCode 为 87014 表示内容含有违法违规内容
      if (errCode === 87014) {
        console.warn('[ContentSecurity] 内容包含敏感信息:', errMsg)
        return false
      }
    }

    // 默认通过（云函数未配置时）
    return true
  } catch (error) {
    console.error('[ContentSecurity] 检查失败:', error)
    // 检查失败时默认通过，避免影响正常使用
    return true
  }
}

/**
 * 检查图片内容是否安全
 * 
 * @param filePath 图片路径
 * @returns 是否安全
 */
export async function checkImageSecurity(filePath: string): Promise<boolean> {
  try {
    const result = await Taro.cloud?.callFunction?.({
      name: 'imgSecCheck',
      data: { filePath }
    })

    if (result && result.result) {
      const { errCode } = result.result as { errCode?: number }
      return errCode === 0
    }

    return true
  } catch (error) {
    console.error('[ContentSecurity] 图片检查失败:', error)
    return true
  }
}

/**
 * 显示内容违规提示
 */
export function showSecurityWarning(): void {
  Taro.showModal({
    title: '内容违规',
    content: '您发布的内容可能包含敏感信息，请修改后重试。',
    showCancel: false,
    confirmText: '我知道了',
  })
}

export default {
  checkTextSecurity,
  checkImageSecurity,
  showSecurityWarning,
}
