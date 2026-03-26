import { useState } from 'react'
import { ConfigProvider, Card, Form, Input, Select, InputNumber, Button, Alert, Image, Space, Spin } from 'antd'
import { PictureOutlined, DownloadOutlined } from '@ant-design/icons'
import type { ImageConfig, ImageRequest } from './types'
import { generateImage, queryImageTask } from './api'

const { TextArea } = Input

const MODELS = [
  { value: 'image-01', label: 'Image-01 (Latest)' },
  { value: 'image-01-hd', label: 'Image-01-HD (High Quality)' },
]

// 预设比例对应的实际像素尺寸 (MiniMax API 标准)
const PRESET_SIZES = [
  { ratio: '1:1', width: 1024, height: 1024, desc: '方形' },
  { ratio: '16:9', width: 1280, height: 720, desc: '宽屏' },
  { ratio: '4:3', width: 1152, height: 864, desc: '标准' },
  { ratio: '3:2', width: 1248, height: 832, desc: '照片' },
  { ratio: '9:16', width: 720, height: 1280, desc: '竖屏' },
  { ratio: '2:3', width: 832, height: 1248, desc: '人像' },
  { ratio: '3:4', width: 864, height: 1152, desc: '竖版' },
  { ratio: '21:9', width: 1344, height: 576, desc: '超宽' },
]

type SizeMode = 'preset' | 'custom'

interface SelectedSize {
  width: number
  height: number
}

const DEFAULT_PROMPT = `一幅宁静的山间风景，日落时分金色光芒洒落山巅。前景中宁静的湖泊倒映着绚丽的天空。中国水墨画风格，笔触细腻，优雅而宁静。`

export default function App() {
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('image-01')
  const [sizeMode, setSizeMode] = useState<SizeMode>('preset')
  const [selectedPresetIndex, setSelectedPresetIndex] = useState(1) // 16:9 默认
  const [customWidth, setCustomWidth] = useState(1024)
  const [customHeight, setCustomHeight] = useState(1024)
  const [sizeError, setSizeError] = useState<string | null>(null)
  const [numImages, setNumImages] = useState(1)
  const [prompt, setPrompt] = useState(DEFAULT_PROMPT)
  const [loading, setLoading] = useState(false)
  const [imageUrls, setImageUrls] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [polling, setPolling] = useState(false)

  const validateSize = (w: number, h: number): string | null => {
    if (w < 512 || w > 2048 || h < 512 || h > 2048) {
      return '尺寸必须在 512-2048 像素之间'
    }
    if (w % 8 !== 0 || h % 8 !== 0) {
      return '尺寸必须是 8 的倍数'
    }
    return null
  }

  const handleGenerate = async () => {
    if (!apiKey.trim()) {
      setError('请输入 API Key')
      return
    }
    if (!prompt.trim()) {
      setError('请输入提示词')
      return
    }
    if (sizeMode === 'custom' && model === 'image-01-hd') {
      setError('自定义尺寸仅支持 image-01 模型，请切换为 image-01')
      return
    }
    if (sizeMode === 'custom' && sizeError) {
      setError(sizeError)
      return
    }

    setLoading(true)
    setError(null)
    setImageUrls([])
    setPolling(false)

    const config: ImageConfig = {
      apiKey: apiKey.trim(),
      baseUrl: 'https://api.minimaxi.com/v1/image_generation',
    }

    const currentSize: SelectedSize = sizeMode === 'preset'
      ? { width: PRESET_SIZES[selectedPresetIndex].width, height: PRESET_SIZES[selectedPresetIndex].height }
      : { width: customWidth, height: customHeight }

    const request: ImageRequest = {
      model,
      prompt: prompt.trim(),
      width: currentSize.width,
      height: currentSize.height,
      n: numImages,
    }

    try {
      const result = await generateImage(config, request)

      if (result.taskId && result.imageUrls.length === 0) {
        setPolling(true)
        // Poll for result
        const pollInterval = setInterval(async () => {
          try {
            const pollResult = await queryImageTask(config, result.taskId!)
            if (pollResult.imageUrls.length > 0) {
              clearInterval(pollInterval)
              setImageUrls(pollResult.imageUrls)
              setPolling(false)
            }
          } catch {
            // Continue polling
          }
        }, 3000)

        // Timeout after 60 seconds
        setTimeout(() => {
          clearInterval(pollInterval)
          if (polling) {
            setError('图片生成超时，请重试')
            setPolling(false)
          }
        }, 60000)
      } else if (result.imageUrls.length > 0) {
        setImageUrls(result.imageUrls)
      } else {
        setError('未返回图片数据')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '未知错误')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ConfigProvider>
      <div style={{ minHeight: '100vh', background: '#f0f2f5', padding: '24px' }}>
        <Card
          title={<><PictureOutlined /> MiniMax Image Generation Demo</>}
          style={{ maxWidth: 800, margin: '0 auto' }}
          extra={
            <Space>
              <a href="https://platform.minimax.io/docs/api-reference/image-generation-t2i" target="_blank" rel="noopener noreferrer">API 文档</a>
              <a href="https://platform.minimax.io" target="_blank" rel="noopener noreferrer">获取 API Key</a>
            </Space>
          }
        >
          <Form layout="vertical">
            <Form.Item label="API Key" required>
              <Input.Password
                placeholder="输入您的 MiniMax API Key"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
              />
            </Form.Item>

            <Form.Item label="模型">
              <Select
                value={model}
                onChange={v => {
                  setModel(v)
                  if (v === 'image-01-hd' && sizeMode === 'custom') {
                    setSizeMode('preset')
                    setSelectedPresetIndex(0)
                  }
                }}
                options={MODELS}
              />
            </Form.Item>

            <Form.Item label="图片尺寸">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
                {PRESET_SIZES.map((size, index) => (
                  <div
                    key={size.ratio}
                    onClick={() => {
                      setSelectedPresetIndex(index)
                      setSizeMode('preset')
                    }}
                    style={{
                      padding: '12px 8px',
                      border: sizeMode === 'preset' && selectedPresetIndex === index
                        ? '2px solid #1677ff'
                        : '1px solid #d9d9d9',
                      borderRadius: 8,
                      cursor: 'pointer',
                      textAlign: 'center',
                      background: sizeMode === 'preset' && selectedPresetIndex === index
                        ? '#e6f4ff'
                        : 'white',
                      transition: 'all 0.2s',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{size.ratio}</div>
                    <div style={{ fontSize: 11, color: '#666' }}>{size.desc}</div>
                    <div style={{ fontSize: 11, color: '#999', marginTop: 4 }}>
                      {size.width}×{size.height}
                    </div>
                  </div>
                ))}
                <div
                  onClick={() => {
                    if (model === 'image-01-hd') {
                      setError('自定义尺寸仅 image-01 模型支持，请先切换模型')
                      return
                    }
                    setSizeMode('custom')
                  }}
                  style={{
                    padding: '12px 8px',
                    border: sizeMode === 'custom'
                      ? '2px solid #1677ff'
                      : model === 'image-01-hd'
                      ? '1px solid #d9d9d9'
                      : '1px solid #d9d9d9',
                    borderRadius: 8,
                    cursor: model === 'image-01-hd' ? 'not-allowed' : 'pointer',
                    textAlign: 'center',
                    background: sizeMode === 'custom' ? '#e6f4ff' : model === 'image-01-hd' ? '#f5f5f5' : 'white',
                    opacity: model === 'image-01-hd' ? 0.6 : 1,
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: 14 }}>自定义</div>
                  <div style={{ fontSize: 11, color: model === 'image-01-hd' ? '#999' : '#666' }}>手动输入</div>
                  <div style={{ fontSize: 11, color: '#999', marginTop: 4 }}>
                    {customWidth}×{customHeight}
                  </div>
                  {model === 'image-01-hd' && (
                    <div style={{ fontSize: 10, color: '#ff4d4f', marginTop: 4 }}>
                      仅 image-01 支持
                    </div>
                  )}
                </div>
              </div>
              <div style={{ fontSize: 12, color: '#999', marginTop: 8 }}>
                {sizeMode === 'custom' && model === 'image-01-hd'
                  ? '⚠️ 自定义尺寸仅 image-01 模型支持，当前选择的是 image-01-hd'
                  : sizeMode === 'custom'
                  ? 'ℹ️ 自定义尺寸仅 image-01 模型支持'
                  : ''}
              </div>

              {sizeMode === 'custom' && (
                <div style={{ marginTop: 12 }}>
                  <Space>
                    <InputNumber
                      min={512}
                      max={2048}
                      step={8}
                      value={customWidth}
                      onChange={v => {
                        const w = v || 512
                        setCustomWidth(w)
                        const err = validateSize(w, customHeight)
                        setSizeError(err)
                      }}
                      addonAfter="宽(px)"
                      status={sizeError ? 'error' : undefined}
                    />
                    <span style={{ color: '#999' }}>×</span>
                    <InputNumber
                      min={512}
                      max={2048}
                      step={8}
                      value={customHeight}
                      onChange={v => {
                        const h = v || 512
                        setCustomHeight(h)
                        const err = validateSize(customWidth, h)
                        setSizeError(err)
                      }}
                      addonAfter="高(px)"
                      status={sizeError ? 'error' : undefined}
                    />
                  </Space>
                  <div style={{ marginTop: 8, fontSize: 12, color: sizeError ? '#ff4d4f' : '#999' }}>
                    {sizeError || '范围: 512-2048 像素，必须是 8 的倍数'}
                  </div>
                </div>
              )}
            </Form.Item>

            <Form.Item label="图片数量 (1-9)">
              <InputNumber
                min={1}
                max={9}
                value={numImages}
                onChange={v => setNumImages(v || 1)}
              />
            </Form.Item>

            <Form.Item label="输入提示词">
              <TextArea
                rows={4}
                placeholder="描述您想要生成的图片..."
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
              />
            </Form.Item>

            <Form.Item>
              <Button
                type="primary"
                icon={<PictureOutlined />}
                loading={loading}
                onClick={handleGenerate}
                block
                size="large"
              >
                生成图片
              </Button>
            </Form.Item>

            {(loading || polling) && (
              <Form.Item>
                <div style={{ textAlign: 'center', padding: '20px' }}>
                  <Spin tip={polling ? '正在等待图片生成...' : '生成中...'} />
                </div>
              </Form.Item>
            )}

            {imageUrls.length > 0 && (
              <Form.Item label="生成的图片">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
                  {imageUrls.map((url, index) => (
                    <div key={index} style={{ textAlign: 'center' }}>
                      <Image
                        src={url}
                        width={150}
                        style={{ borderRadius: 8 }}
                      />
                      <div>
                        <Button
                          type="link"
                          icon={<DownloadOutlined />}
                          href={url}
                          download={`minimax-image-${index + 1}.png`}
                          target="_blank"
                          size="small"
                        >
                          下载
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Form.Item>
            )}

            {error && (
              <Form.Item>
                <Alert type="error" message={error} showIcon closable />
              </Form.Item>
            )}
          </Form>
        </Card>
      </div>
    </ConfigProvider>
  )
}
