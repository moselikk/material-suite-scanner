export type ScanResult = {
  success: boolean
  result?: string
  error?: string
  cancelled?: boolean
}

export type ScanEvents = {
  'scan:start': void
  'scan:result': ScanResult
}

export type ScanResultHandler = (result: ScanResult) => void

export interface ScannerOptions {
  /**
   * 是否启用调试日志
   */
  debug?: boolean

  /**
   * 默认首选策略配置
   */
  preferredStrategies?: {
    /**
     * 单次扫码首选策略
     */
    single?: string
    /**
     * 连续扫码首选策略
     */
    continuous?: string
  }

  /**
   * Web 摄像头策略配置
   */
  webCamera?: {
    /**
     * WASM 文件路径
     */
    wasmPath?: string
    /**
     * 摄像头约束配置
     */
    constraints?: MediaStreamConstraints
  }
}
