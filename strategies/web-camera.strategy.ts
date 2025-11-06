import { Capacitor } from '@capacitor/core'
import { createApp, h, type Component } from 'vue'
import type { ScannerStrategy, WebCameraScanOptions } from './types'
import type { ScanResult } from '../types'
import WebScannerComponent from '../components/WebScanner.vue'

export class WebCameraScannerStrategy implements ScannerStrategy {
  public readonly id = 'web-camera'
  public readonly name = '浏览器摄像头扫描'

  public async isSupported(): Promise<boolean> {
    // 只要浏览器支持 getUserMedia API，此策略就可用
    const hasMediaDevices = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
    const platform = (window as any).Capacitor?.getPlatform?.() || 'web'
    console.log(
      `WebCameraScannerStrategy: Platform=${platform}, hasMediaDevices=${hasMediaDevices}`
    )
    return hasMediaDevices
  }

  public scan(options: WebCameraScanOptions = {}): Promise<ScanResult> {
    return new Promise((resolve) => {
      const { embedded = false, container: customContainer } = options

      const container =
        embedded && customContainer ? customContainer : document.createElement('div')

      if (!embedded) {
        container.style.position = 'fixed'
        container.style.top = '0'
        container.style.left = '0'
        container.style.width = '100vw'
        container.style.height = '100vh'
        container.style.zIndex = '9999'
        document.body.appendChild(container)
      }

      const app = createApp({
        render: () =>
          h(WebScannerComponent, {
            onScan: (result: ScanResult) => {
              resolve(result)
              app.unmount()
              if (!embedded) {
                document.body.removeChild(container)
              }
            }
          })
      })

      app.mount(container)
    })
  }
}
