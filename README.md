# MiniMax Image Generation Demo

## API 文档

- [MiniMax Image API 官方文档](https://platform.minimax.io/docs/api-reference/image-generation-t2i)
- [MiniMax Platform](https://platform.minimax.io)

---

基于 MiniMax API 的文生图演示项目。

## 功能

- 调用 MiniMax Image-01 / Image-01-HD 模型进行文本转图像
- 支持多种图片比例（1:1, 16:9, 4:3, 3:2, 2:3, 3:4, 9:16, 21:9）
- 支持自定义图片尺寸（512-2048 像素，必须是 8 的倍数，**仅 image-01 模型支持**）
- 支持生成 1-9 张图片
- 支持图片下载

## 使用方法

### 1. 安装依赖

```bash
pnpm install
```

### 2. 获取 API Key

访问 [MiniMax Platform](https://platform.minimaxi.com) 注册并获取 API Key。

### 3. 启动开发服务器

```bash
pnpm dev
```

### 4. 使用

1. 打开浏览器访问 `http://localhost:5173`
2. 输入您的 MiniMax API Key
3. 选择模型、图片比例和数量
4. 输入图片描述（提示词）
5. 点击"生成图片"按钮
6. 等待生成完成后，点击下载按钮保存图片

### 主要参数

- **model**: `image-01` (最新) / `image-01-hd` (高质量)
- **prompt**: 图片描述，支持中英文
- **width/height**: 自定义尺寸（512-2048，必须是 8 的倍数），**仅 image-01 支持**
- **aspect_ratio**: 图片比例（当不使用 width/height 时生效）
  - `1:1` - 方形 (1024×1024)
  - `16:9` - 横屏 (1280×720)
  - `4:3` - 标准 (1152×864)
  - `3:2` - 照片 (1248×832)
  - `2:3` / `3:4` - 竖屏
  - `9:16` - 竖屏 (720×1280)
  - `21:9` - 超宽屏 (1344×576)
- **num_images**: 生成数量 (1-9)
