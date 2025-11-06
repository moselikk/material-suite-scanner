import { Capacitor } from '@capacitor/core'
import { BarcodeScanner, BarcodeFormat, LensFacing } from '@capacitor-mlkit/barcode-scanning'
import { createApp, h, type Component } from 'vue'
import type { ScannerStrategy } from './types'
import type { ScanResult } from '../types'
import MLKitScannerComponent from '../components/MLKitScanner.vue'

export class MLKitScannerStrategy implements ScannerStrategy {
  public readonly id = 'ml-kit'
  public readonly name = 'ML Kit 扫描'

  public async isSupported(): Promise<boolean> {
    // ML Kit 在 Android 和 iOS 上都可用，但 Web 端需要 polyfill
    const platform = Capacitor.getPlatform()
    const supported = platform !== 'web'

    // 对于调试目的，在移动平台上总是返回 true
    // 这样用户可以在设置页面看到所有可用的策略
    if (platform === 'android' || platform === 'ios') {
      console.log('MLKitScannerStrategy: Mobile platform detected, assuming ML Kit is available')
      return true
    }

    return supported
  }

  public async scan(): Promise<ScanResult> {
    return new Promise((resolve) => {
      const container = document.createElement('div')
      container.style.position = 'fixed'
      container.style.top = '0'
      container.style.left = '0'
      container.style.width = '100vw'
      container.style.height = '100vh'
      container.style.zIndex = '9999'
      document.body.appendChild(container)

      const app = createApp({
        render: () =>
          h(MLKitScannerComponent, {
            onScan: (result: ScanResult) => {
              resolve(result)
              app.unmount()
              document.body.removeChild(container)
            }
          })
      })

      app.mount(container)
    })
  }

}
