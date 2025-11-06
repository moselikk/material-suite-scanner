import type { App } from 'vue'
import { Capacitor } from '@capacitor/core'
import { useScanner } from './useScanner'
import { scannerManager } from './scanner.manager'
import { MLKitScannerStrategy } from './strategies/ml-kit.strategy'
import { WebCameraScannerStrategy } from './strategies/web-camera.strategy'
import { CapacitorScannerStrategy } from './strategies/capacitor.strategy'
import { DataWedgeStrategy } from './strategies/datawedge.strategy'
import { OnScanStrategy } from './strategies/onscan.strategy'
import { vScanner } from './vScanner'
import type { ScanResult, ScanResultHandler, ScannerOptions } from './types'
import type { ScannerStrategy } from './strategies/types'

const scannerPlugin = {
  install(app: App, options?: ScannerOptions) {
    if (options?.debug) {
      console.log('Scanner plugin options:', options)
    }

    // 1. 注册摄像头相关的策略
    scannerManager.register(
      new CapacitorScannerStrategy(),
      new MLKitScannerStrategy(),
      new WebCameraScannerStrategy()
    )

    // 2. 根据平台独立初始化硬件扫码
    if (Capacitor.isNativePlatform()) {
      const dataWedge = new DataWedgeStrategy()
      dataWedge.startContinuousListening((result) => {
        scannerManager.handleScanResult(result)
      })
      if (options?.debug) {
        console.log('DataWedge hardware scanner initialized.')
      }
    } else {
      const onScan = new OnScanStrategy()
      onScan.startContinuousListening((result) => {
        scannerManager.handleScanResult(result)
      })
      if (options?.debug) {
        console.log('OnScan hardware scanner initialized.')
      }
    }

    // 3. 在应用启动时异步初始化，检测支持的策略
    scannerManager
      .initialize()
      .then(() => {
        if (options?.debug) {
          console.log('Scanner plugin initialized.')
          const supported = scannerManager.getSupportedStrategies()
          console.log(
            'Supported scanner strategies:',
            supported.map((s) => s.name)
          )
        }

        // 4. 配置首选策略（如果提供了选项）
        if (options?.preferredStrategies?.single) {
          scannerManager.setPreferredStrategy(options.preferredStrategies.single, 'single')
        }
      })
      .catch((err) => {
        console.error('Failed to initialize scanner plugin:', err)
      })
    app.directive('scanner', vScanner)
  }
}

// 导出核心功能和类型
export { useScanner, scannerPlugin, scannerManager }
export type { ScanResult, ScanResultHandler, ScannerStrategy }
