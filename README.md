# 攒钱小本本 (Saving Little Notebook)

一个简洁美观的**微信小程序**，帮助用户轻松记录收支、管理攒钱计划。

## 技术栈

- **前端**: 微信小程序原生框架 (WXML + WXSS + JavaScript)
- **后端**: FastAPI + Python 3.11
- **数据库**: MySQL 8.0
- **容器化**: Docker + Docker Compose

## 快速开始

### 1. 启动后端服务

```bash
docker compose up --build -d
```

### 2. 获取本机 IP 地址

```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

记下您的局域网 IP（如 `192.168.x.x`）

### 3. 配置小程序 API 地址

小程序会自动根据当前环境（开发/体验/正式）选择 API 地址。如需手动调整，请修改 `frontend/app.js` 中的 `getApiUrl` 函数。

默认情况下，开发环境使用 `http://localhost:10387/api`。

### 4. 导入小程序项目

1. 下载并安装[微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 打开开发者工具，选择"导入项目"
3. 选择 `frontend/` 目录
4. AppID 选择"测试号"或使用您自己的 AppID
5. **重要**：在右上角"详情" → "本地设置"中勾选"不校验合法域名"

## 服务地址

- **后端 API**: `http://localhost:10387`
- **API 文档**: `http://localhost:10387/docs`
- **小程序**: 在微信开发者工具中运行

## 核心功能

### ✨ 主要特性
- **仪表盘**：实时显示余额、收入、支出统计
- **记账列表**：完整的收支记录，支持删除
- **快速记账**：简洁的表单，支持收入/支出切换
- **攒钱计划**：可视化进度条显示攒钱目标

### 🎨 UI/UX 亮点
- 现代化玻璃态卡片设计
- 渐变色和圆角元素
- 自定义弹窗（非原生 wx.showModal 文本提示）
- 流畅的动画过渡
- 响应式布局

## 项目结构

```
/
├── backend/          # FastAPI 后端
├── frontend/         # 微信小程序前端
│   ├── app.js        # 小程序入口
│   ├── app.json      # 全局配置
│   ├── app.wxss      # 全局样式
│   ├── pages/        # 页面
│   │   ├── index/    # 首页
│   │   ├── add-record/ # 添加记录
│   │   └── plans/    # 攒钱计划
│   ├── utils/        # 工具函数
│   └── images/       # tabBar 图标
└── docker-compose.yml
```

## 注意事项

> **重要**：
1. 小程序需在真机或模拟器中测试，确保网络可达后端 API
2. TabBar 图标建议使用本地资源
3. 本地测试时记得在开发者工具中取消域名校验
