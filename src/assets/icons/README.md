# TabBar 图标资源

请在此目录下放置 TabBar 图标，需要以下文件：

## 所需图标

| 文件名 | 说明 | 尺寸 |
|--------|------|------|
| `home.png` | 首页图标（未选中） | 81x81 |
| `home-active.png` | 首页图标（选中） | 81x81 |
| `notes.png` | 笔记图标（未选中） | 81x81 |
| `notes-active.png` | 笔记图标（选中） | 81x81 |
| `cards.png` | 卡片图标（未选中） | 81x81 |
| `cards-active.png` | 卡片图标（选中） | 81x81 |
| `community.png` | 社区图标（未选中） | 81x81 |
| `community-active.png` | 社区图标（选中） | 81x81 |
| `user.png` | 我的图标（未选中） | 81x81 |
| `user-active.png` | 我的图标（选中） | 81x81 |

## 颜色规范

- 未选中状态：`#999999`
- 选中状态：`#0A2E5C`（主色深蓝）

## 图标风格建议

- 线性图标，线条粗细 2px
- 简洁大方，与应用整体风格一致
- 可以使用 iconfont 或 Figma 设计后导出

## 临时方案

如果暂时没有图标资源，可以修改 `app.config.ts` 中的 tabBar 配置，移除 iconPath 配置，使用纯文字 TabBar。
