/**
 * 编辑个人资料页面
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */

import { useState } from 'react'
import { View, Text, Input, Image, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useAuthStore } from '../../stores'
import { authApi } from '../../services/api'
import './index.scss'

export default function ProfileEdit() {
  const { user, setUser } = useAuthStore()
  const [name, setName] = useState(user?.name || '')
  const [bio, setBio] = useState(user?.bio || '')
  const [avatar, setAvatar] = useState(user?.avatar || '')
  const [saving, setSaving] = useState(false)

  const handleChooseAvatar = async () => {
    try {
      const res = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
      })
      
      if (res.tempFilePaths && res.tempFilePaths[0]) {
        // 暂时使用本地路径预览
        setAvatar(res.tempFilePaths[0])
        Taro.showToast({ title: '头像上传功能需要配置', icon: 'none' })
      }
    } catch (error) {
      console.log('取消选择')
    }
  }

  const handleSave = async () => {
    if (!name.trim()) {
      Taro.showToast({ title: '请输入昵称', icon: 'error' })
      return
    }

    setSaving(true)
    try {
      const updatedUser = await authApi.updateProfile({
        name: name.trim(),
        bio: bio.trim() || undefined,
      })
      
      setUser(updatedUser)
      Taro.showToast({ title: '保存成功', icon: 'success' })
      
      setTimeout(() => {
        Taro.navigateBack()
      }, 1000)
    } catch (error) {
      console.error('保存失败:', error)
      Taro.showToast({ title: '保存失败', icon: 'error' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <View className='profile-edit-page'>
      {/* 头像 */}
      <View className='avatar-section' onClick={handleChooseAvatar}>
        {avatar ? (
          <Image className='avatar' src={avatar} mode='aspectFill' />
        ) : (
          <View className='avatar placeholder'>
            <Text>{name[0] || '?'}</Text>
          </View>
        )}
        <Text className='avatar-hint'>点击更换头像</Text>
      </View>

      {/* 表单 */}
      <View className='form-section'>
        <View className='form-item'>
          <Text className='form-label'>昵称</Text>
          <Input
            className='form-input'
            placeholder='请输入昵称'
            value={name}
            onInput={(e) => setName(e.detail.value)}
            maxlength={20}
          />
        </View>
        
        <View className='form-item'>
          <Text className='form-label'>简介</Text>
          <Input
            className='form-input'
            placeholder='一句话介绍自己'
            value={bio}
            onInput={(e) => setBio(e.detail.value)}
            maxlength={100}
          />
        </View>

        <View className='form-item disabled'>
          <Text className='form-label'>邮箱</Text>
          <Text className='form-value'>{user?.email || '-'}</Text>
        </View>
      </View>

      {/* 保存按钮 */}
      <View className='save-section'>
        <Button 
          className='save-btn' 
          onClick={handleSave}
          loading={saving}
          disabled={saving}
        >
          {saving ? '保存中...' : '保存'}
        </Button>
      </View>
    </View>
  )
}
