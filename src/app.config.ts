/**
 * 小程序全局配置
 * 
 * @author 小华同学 ai
 * @created 2026-01-28
 */
export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/notes/index',
    'pages/note-detail/index',
    'pages/mindmaps/index',
    'pages/mindmap-generate/index',
    'pages/mindmap-detail/index',
    'pages/cards/index',
    'pages/card-review/index',
    'pages/card-create/index',
    'pages/card-edit/index',
    'pages/folder-manage/index',
    'pages/category-manage/index',
    'pages/category-edit/index',
    'pages/ai-assistant/index',
    'pages/community/index',
    'pages/post-detail/index',
    'pages/post-create/index',
    'pages/tag-posts/index',
    'pages/settings/index',
    'pages/profile-edit/index',
    'pages/ai-settings/index',
    'pages/doc-upload/index',
    'pages/auth/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#0A2E5C',
    navigationBarTitleText: 'ChatNote',
    navigationBarTextStyle: 'white',
    backgroundColor: '#FDF9F3'
  },
  tabBar: {
    color: '#999999',
    selectedColor: '#0A2E5C',
    backgroundColor: '#FFFFFF',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '首页'
      },
      {
        pagePath: 'pages/notes/index',
        text: '笔记'
      },
      {
        pagePath: 'pages/cards/index',
        text: '卡片'
      },
      {
        pagePath: 'pages/community/index',
        text: '社区'
      },
      {
        pagePath: 'pages/settings/index',
        text: '我的'
      }
    ]
  }
})
