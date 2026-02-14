import { PropsWithChildren, useEffect } from 'react'
import { useLaunch } from '@tarojs/taro'
import { useThemeStore } from './stores/themeStore'
import './app.scss'
import './styles/theme.scss'

/**
 * ChatNote 微信小程序入口
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */
function App({ children }: PropsWithChildren) {
  const { initTheme, isDarkMode } = useThemeStore()

  useLaunch(() => {
    console.log('ChatNote 小程序启动')
    // 初始化主题
    initTheme()
  })

  // children 是将要会渲染的页面
  // 根据主题状态添加 dark-mode 类
  return (
    <view className={isDarkMode ? 'dark-mode' : ''}>
      {children}
    </view>
  )
}

export default App
