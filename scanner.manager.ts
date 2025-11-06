import type { ScannerStrategy } from './strategies/types'
import type { ScannerOptions, ScanResult } from './types'
import { Capacitor } from '@capacitor/core'

type ScanMode = 'single'

class ScannerManager {
  private strategies: ScannerStrategy[] = []
  private supportedStrategies: ScannerStrategy[] = []
  private userPreferredStrategyIds: Record<ScanMode, string | null> = {
    single: null
  }
  private options: ScannerOptions = {}
  private resultHandler: ((result: ScanResult) => void) | null = null

  public register(...newStrategies: ScannerStrategy[]): void {
    this.strategies.push(...newStrategies)
  }

  public configure(options: ScannerOptions): void {
    this.options = options
    if (options.debug) {
      console.log('Scanner manager configured with options:', options)
    }
  }

  /**
   * 设置结果处理程序，用于派发扫描结果
   * @param handler 结果处理函数
   */
  public setResultHandler(handler: (result: ScanResult) => void): void {
    this.resultHandler = handler
  }

  /**
   * 公开的接口，用于处理来自外部（如独立硬件扫码）的扫描结果
   * @param result 扫描结果
   */
  public handleScanResult(result: ScanResult): void {
    this.emitScanResult(result)
  }

  public async initialize(): Promise<void> {
    this.supportedStrategies = []

    for (const strategy of this.strategies) {
      const isSupported = await strategy.isSupported()
      if (isSupported) {
        this.supportedStrategies.push(strategy)
      } else {
        console.log(
          `ScannerManager: Strategy ${strategy.name} is not supported in current environment`
        )
      }
    }

    console.log(`ScannerManager: Total supported strategies: ${this.supportedStrategies.length}`)
    console.log(
      'ScannerManager: Supported strategies:',
      this.supportedStrategies.map((s) => s.name)
    )

    this.loadPreferredStrategies()
  }

  public getSupportedStrategies(mode?: ScanMode): ScannerStrategy[] {
    const preferredId = mode ? this.userPreferredStrategyIds[mode] : null
    let strategies = [...this.supportedStrategies]

    // Apply default priority order if no user preference
    if (!preferredId) {
      strategies.sort((a, b) => {
        const priorityOrder = ['ml-kit', 'capacitor-official', 'web-camera']
        const aIndex = priorityOrder.indexOf(a.id)
        const bIndex = priorityOrder.indexOf(b.id)
        if (aIndex === -1) return 1
        if (bIndex === -1) return -1
        return aIndex - bIndex
      })
    } else {
      strategies.sort((a, b) => {
        if (a.id === preferredId) return -1
        if (b.id === preferredId) return 1
        return 0
      })
    }

    return strategies
  }

  public getBestStrategy(mode: ScanMode = 'single'): ScannerStrategy | undefined {
    return this.getSupportedStrategies(mode)[0]
  }

  public getStrategyById(id: string): ScannerStrategy | undefined {
    return this.supportedStrategies.find((s) => s.id === id)
  }

  public setPreferredStrategy(strategyId: string | null, mode: ScanMode): void {
    this.userPreferredStrategyIds[mode] = strategyId
    this.savePreferredStrategies()
  }

  public getPreferredStrategy(mode: ScanMode): string | null {
    return this.userPreferredStrategyIds[mode]
  }

  private savePreferredStrategies(): void {
    try {
      localStorage.setItem(
        'scanner-preferred-strategy',
        JSON.stringify(this.userPreferredStrategyIds)
      )
    } catch (e) {
      console.error('Failed to save scanner preference:', e)
    }
  }

  /**
   * 检测当前运行环境
   */
  public getEnvironment(): 'android' | 'web' | 'other' {
    if (typeof window === 'undefined') {
      return 'other'
    }

    // 使用 Capacitor 检测平台
    const platform = (window as any).Capacitor?.getPlatform?.() || 'web'

    if (platform === 'android') {
      return 'android'
    } else if (platform === 'web') {
      return 'web'
    } else {
      return 'other'
    }
  }

  private loadPreferredStrategies(): void {
    try {
      const stored = localStorage.getItem('scanner-preferred-strategy')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (parsed.single) this.userPreferredStrategyIds.single = parsed.single
      }
    } catch (e) {
      console.error('Failed to load scanner preference:', e)
    }
  }

  /**
   * 派发扫描结果事件
   */
  private emitScanResult(result: ScanResult): void {
    // 如果设置了结果处理程序，则调用它
    if (this.resultHandler) {
      this.resultHandler(result)
    } else {
      console.warn('ScannerManager: No result handler set, scan result not emitted')
    }
  }
}

export const scannerManager = new ScannerManager()
