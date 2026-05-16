# TabBar 图标创建指南

由于小程序要求 tabBar 必须有图标才能显示，这里提供两种解决方案：

## 方案1：快速临时方案（推荐）
使用纯色占位图标，可以用在线工具快速生成：

访问：https://via.placeholder.com/81x81/999999/999999.png
- 灰色图标（未选中）：81x81，颜色 #999999
- 紫色图标（选中）：81x81，颜色 #6366f1

下载后重命名为：
- `home.png`, `home-active.png`
- `plan.png`, `plan-active.png`

## 方案2：使用 iconfont（质量更好）

1. 访问 [iconfont.cn](https://www.iconfont.cn/)
2. 搜索"home"、"target"等关键词
3. 选择图标并下载 PNG 格式（81x81px）
4. 上传到微信开发者工具并修改 app.json 添加图标路径

## 方案3：临时去除图标（当前状态）
当前配置为纯文本模式，小程序可以正常运行但 tabBar 只显示文字。

## 文件位置
所有图标应放在：`/Users/yuwangi/Documents/www/test/longmao/2387/frontend/images/`

## 恢复图标配置
创建图标后，在 `app.json` 的 tabBar 配置中添加：
```json
{
  "pagePath": "pages/index/index",
  "text": "记账",
  "iconPath": "images/home.png",
  "selectedIconPath": "images/home-active.png"
}
```
