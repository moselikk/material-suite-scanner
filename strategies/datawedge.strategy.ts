import { DataWedge } from 'capacitor-datawedge'
import { Capacitor } from '@capacitor/core'
import type { PluginListenerHandle } from '@capacitor/core'
import type { ScannerStrategy } from './types'
import type { ScanResult } from '../types'
import { hasFocusedInputElement } from '../ignoreIfFocusOn'

/**
 * Implements scanning using Zebra's DataWedge service on Capacitor.
 * This strategy listens for 'scan' events broadcast by DataWedge.
 */
export class DataWedgeStrategy implements ScannerStrategy {
  readonly id = 'datawedge'
  readonly name = 'DataWedge (硬件扫码)'

  private listener: PluginListenerHandle | null = null
  private isListening = false

  async isSupported(): Promise<boolean> {
    return Capacitor.isNativePlatform()
  }

  /**
   * 启动持续监听 DataWedge 扫码事件
   * @param onResult 结果回调函数
   * @returns 返回停止监听的函数
   */
  async startContinuousListening(onResult: (result: ScanResult) => void): Promise<() => void> {
    if (!DataWedge) {
      console.warn('DataWedge plugin not available')
      return () => {}
    }

    this.isListening = true

    try {
      // 添加监听器 - DataWedge.addListener 返回 Promise
      this.listener = await DataWedge.addListener('scan', (event) => {
        if (!this.isListening) return
        if (hasFocusedInputElement()) return
        if (event && event.data) {
          onResult({
            success: true,
            result: event.data
          })
        }
      })

      console.log('DataWedgeStrategy: Continuous listening started')
    } catch (error) {
      console.error('DataWedgeStrategy: Failed to start continuous listening:', error)
    }

    // 返回停止监听函数
    return async () => {
      this.isListening = false
      if (this.listener) {
        try {
          await this.listener.remove()
          this.listener = null
        } catch (error) {
          console.warn('Failed to remove DataWedge listener:', error)
        }
      }
    }
  }

  async scan(): Promise<ScanResult> {
    return {
      success: true,
      result: 'scan result'
    }
  }

  getComponent() {
    // This strategy does not provide a UI component for embedded scanning,
    // as it relies on a system-level service.
    return undefined
  }
}
