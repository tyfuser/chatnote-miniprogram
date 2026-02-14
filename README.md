# ChatNote 微信小程序

ChatNote 浏览器插件的配套微信小程序，提供笔记管理、知识卡片复习、AI 智能助手和社区分享等功能。

## 功能特性

- **微信登录**: 一键微信授权登录，与 Web 端账号互通
- **笔记管理**: 浏览和管理 AI 对话笔记，支持分区筛选
- **知识卡片**: SM-2 间隔重复算法复习，高效记忆知识点
- **AI 助手**: 基于笔记知识库的智能问答
- **知识社区**: 分享笔记和卡片，与他人交流学习
- **文档处理**: 上传 PDF/PPT/Word 文档自动生成笔记

## 技术栈

- **框架**: Taro 4.x + React 18
- **语言**: TypeScript
- **样式**: SCSS
- **状态管理**: Zustand
- **构建**: Webpack 5

## 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9
- 微信开发者工具

### 安装依赖

```bash
cd chatnote-miniprogram
npm install
```

### 配置

1. **配置 AppID**

编辑 `project.config.json`，将 `appid` 替换为你的小程序 AppID：

```json
{
  "appid": "your-appid-here"
}
```

2. **配置后端地址**

编辑 `src/services/request.ts`，修改 `BASE_URL`：

```typescript
const BASE_URL = 'https://your-domain.com/api'
```

3. **后端环境变量**

在后端 `.env` 文件中添加微信配置：

```env
WECHAT_APPID=your-appid
WECHAT_SECRET=your-secret
```

### 开发

```bash
# 启动微信小程序开发模式
npm run dev:weapp

# 启动 H5 开发模式
npm run dev:h5
```

### 构建

```bash
# 构建微信小程序
npm run build:weapp

# 构建 H5
npm run build:h5
```

### 使用微信开发者工具

1. 打开微信开发者工具
2. 导入项目，选择 `chatnote-miniprogram` 目录
3. 填入你的 AppID
4. 项目会自动加载 `dist` 目录下的编译产物

## 项目结构

```
chatnote-miniprogram/
├── config/                 # Taro 配置
│   ├── index.ts
│   ├── dev.ts
│   └── prod.ts
├── src/
│   ├── app.tsx            # 入口文件
│   ├── app.config.ts      # 全局配置
│   ├── app.scss           # 全局样式
│   ├── pages/             # 页面
│   │   ├── index/         # 首页
│   │   ├── notes/         # 笔记列表
│   │   ├── note-detail/   # 笔记详情
│   │   ├── cards/         # 知识卡片
│   │   ├── card-review/   # 卡片复习
│   │   ├── ai-assistant/  # AI 助手
│   │   ├── community/     # 社区
│   │   ├── post-detail/   # 帖子详情
│   │   ├── settings/      # 设置
│   │   └── auth/          # 登录
│   ├── components/        # 公共组件
│   ├── services/          # API 服务
│   │   ├── api.ts         # API 封装
│   │   └── request.ts     # 请求工具
│   ├── stores/            # 状态管理
│   │   └── authStore.ts   # 认证状态
│   ├── types/             # 类型定义
│   └── utils/             # 工具函数
├── project.config.json    # 小程序配置
├── package.json
└── tsconfig.json
```

## 后端 API 改动

小程序需要后端支持以下新增 API：

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/auth/wechat` | POST | 微信登录 |
| `/api/auth/bindWechat` | POST | 绑定微信 |
| `/api/auth/unbindWechat` | POST | 解绑微信 |
| `/api/auth/wechat/status` | GET | 微信配置状态 |

数据库新增字段（User 表）：
- `wechatOpenId`: 微信 openId
- `wechatUnionId`: 微信 unionId

## 小程序审核注意事项

1. **域名配置**: 在微信公众平台配置服务器域名（必须 HTTPS）
2. **内容安全**: 用户生成内容需要接入微信内容安全 API
3. **隐私协议**: 需要配置用户隐私保护指引
4. **类目选择**: 建议选择「工具」-「效率」类目

## 图标资源

TabBar 图标需要放置在 `src/assets/icons/` 目录下：

- `home.png` / `home-active.png` - 首页
- `notes.png` / `notes-active.png` - 笔记
- `cards.png` / `cards-active.png` - 卡片
- `community.png` / `community-active.png` - 社区
- `user.png` / `user-active.png` - 我的

建议尺寸：81x81 像素

## 设计规范

遵循 ChatNote 设计规范：

| 用途 | 色值 |
|------|------|
| 主色 | `#0A2E5C`（深蓝） |
| 辅色 | `#D4AF37`（古金色） |
| 背景 | `#FDF9F3`（米白） |
| 文字 | `#333333`（深灰） |
| 圆角 | `40rpx`（卡片） |

## License

MIT
