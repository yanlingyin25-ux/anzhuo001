# 待办事项

一个支持文件夹归档、截止日期提醒、日历订阅的全栈待办应用。

## 功能特性

- ✅ **待办管理**：添加、编辑、删除、标记完成
- 📁 **文件夹归档**：创建文件夹，将待办分类归档
- 📅 **截止日期**：为待办设置截止日期，到期提醒
- 🔊 **操作音效**：完成、添加、删除均有音效反馈
- 📆 **日历订阅**：通过 iCal/WebCal 同步到系统日历
- 📱 **PWA 支持**：可安装到手机主屏幕，离线可用
- 🤖 **Android 应用**：基于 Capacitor 封装的原生 APK

## 快速开始

### 方式一：Web 浏览器（最简单）

```bash
npm install
npm start
```

打开 http://localhost:3000 即可使用。支持 PWA，可添加到手机主屏幕。

### 方式二：Android APK（推荐）

#### 方法 A：GitHub Actions 自动构建（无需本地环境）

1. 将此项目 push 到你的 GitHub 仓库
2. 进入 Actions → Build Android APK
3. 点击 "Run workflow" 手动触发，或等待自动构建
4. 构建完成后，在 Artifacts 中下载 `app-debug.apk`
5. 将 APK 传到手机安装即可

#### 方法 B：本地用 Android Studio 构建

**前提**：安装 [Android Studio](https://developer.android.com/studio)

```bash
# 1. 安装依赖
npm install

# 2. 同步 Capacitor（将 web 资源复制到 Android 项目）
npx cap sync android

# 3. 用 Android Studio 打开 Android 项目
npx cap open android

# 4. 在 Android Studio 中点击 Build → Build Bundle(s) / APK(s) → Build APK(s)
#    生成的 APK 位于：android/app/build/outputs/apk/debug/app-debug.apk
```

#### 方法 C：命令行构建（需要 Java + Android SDK）

```bash
# 安装依赖
npm install

# 同步资源
npx cap sync android

# 构建 Debug APK
cd android && ./gradlew assembleDebug

# APK 输出位置
# android/app/build/outputs/apk/debug/app-debug.apk
```

## 日历订阅

应用内置 iCal 日历订阅功能，可将带截止日期的待办同步到系统日历。

订阅地址：`http://<你的服务器地址>/api/calendar.ics`

支持：Apple 日历、Google 日历、Outlook 等。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | 原生 HTML5 / CSS3 / JavaScript |
| 后端 | Node.js + Express |
| 移动端 | Capacitor（开源） |
| 日历 | iCal / RFC 5545 |
| PWA | Service Worker + Web App Manifest |

## 项目结构

```
├── server.js              # Express 后端服务器
├── capacitor.config.json  # Capacitor 配置
├── package.json           # 项目依赖
├── public/                # 前端静态文件（也是 Capacitor 的 web 资源）
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   ├── sw.js              # Service Worker（PWA 离线支持）
│   ├── manifest.json      # PWA 配置
│   └── icon-*.png         # 应用图标
├── android/               # Capacitor 生成的原生 Android 项目
└── .github/workflows/     # GitHub Actions 自动构建
```

## API 接口

### 文件夹
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/folders` | 获取所有文件夹 |
| POST | `/api/folders` | 创建文件夹 |
| PUT | `/api/folders/:id` | 重命名文件夹 |
| DELETE | `/api/folders/:id` | 删除文件夹 |

### 待办
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/todos` | 获取待办（支持 `?folderId=` 筛选） |
| POST | `/api/todos` | 创建待办（含 `dueDate` 截止日期） |
| PUT | `/api/todos/:id` | 更新待办 |
| DELETE | `/api/todos/:id` | 删除待办 |
| DELETE | `/api/todos/completed` | 清除已完成 |

### 日历
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/calendar.ics` | iCal 订阅文件 |
| GET | `/api/calendar/webcal` | 获取订阅 URL |

## License

MIT
