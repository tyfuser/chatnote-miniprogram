/**
 * 文档上传组件
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useState } from 'react'
import { View, Text, Progress } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { documentApi } from '../services/api'
import './DocumentUpload.scss'

interface DocumentUploadProps {
  categoryId?: string
  onSuccess?: (taskId: string) => void
  onError?: (error: string) => void
}

// 支持的文件类型
const SUPPORTED_TYPES = ['pdf', 'pptx', 'docx']
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB

export default function DocumentUpload({ categoryId, onSuccess, onError }: DocumentUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [fileName, setFileName] = useState('')

  const handleChooseFile = async () => {
    if (uploading) return

    try {
      // 选择文件
      const res = await Taro.chooseMessageFile({
        count: 1,
        type: 'file',
        extension: SUPPORTED_TYPES,
      })

      const file = res.tempFiles[0]
      
      // 检查文件大小
      if (file.size > MAX_FILE_SIZE) {
        Taro.showToast({
          title: '文件不能超过 10MB',
          icon: 'error',
        })
        return
      }

      // 检查文件类型
      const ext = file.name.split('.').pop()?.toLowerCase()
      if (!ext || !SUPPORTED_TYPES.includes(ext)) {
        Taro.showToast({
          title: '不支持的文件类型',
          icon: 'error',
        })
        return
      }

      setFileName(file.name)
      setUploading(true)
      setProgress(0)

      // 上传文件
      const result = await documentApi.upload(file.path, {
        categoryId,
        isBilingual: false,
      })

      setProgress(100)
      
      Taro.showToast({
        title: '上传成功',
        icon: 'success',
      })

      onSuccess?.((result as { id: string }).id)
    } catch (error) {
      console.error('上传失败:', error)
      const errorMsg = error instanceof Error ? error.message : '上传失败'
      Taro.showToast({
        title: errorMsg,
        icon: 'error',
      })
      onError?.(errorMsg)
    } finally {
      setUploading(false)
      setProgress(0)
      setFileName('')
    }
  }

  return (
    <View className='document-upload'>
      {uploading ? (
        <View className='upload-progress'>
          <Text className='file-name'>{fileName}</Text>
          <Progress
            percent={progress}
            strokeWidth={4}
            activeColor='#0A2E5C'
            backgroundColor='#E5E5E5'
          />
          <Text className='progress-text'>上传中...</Text>
        </View>
      ) : (
        <View className='upload-trigger' onClick={handleChooseFile}>
          <Text className='upload-icon'>📄</Text>
          <Text className='upload-title'>选择文档</Text>
          <Text className='upload-hint'>支持 PDF、PPT、Word 格式，最大 10MB</Text>
        </View>
      )}
    </View>
  )
}
