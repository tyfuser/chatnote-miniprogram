/**
 * 编辑分区页面
 * 此页面为占位，实际编辑功能已在 category-manage 页面中通过弹窗实现
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useEffect } from 'react'
import { View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'

export default function CategoryEdit() {
  const router = useRouter()
  
  useEffect(() => {
    // 重定向到分区管理页面
    Taro.redirectTo({ url: '/pages/category-manage/index' })
  }, [])

  return <View />
}
