import { Capacitor } from '@capacitor/core'
import { Camera } from '@capacitor/camera'
import {
  CapacitorBarcodeScanner,
  CapacitorBarcodeScannerTypeHint,
  CapacitorBarcodeScannerCameraDirection,
  CapacitorBarcodeScannerScanOrientation,
  CapacitorBarcodeScannerAndroidScanningLibrary,
  type CapacitorBarcodeScannerOptions
} from '@capacitor/barcode-scanner'
import type { ScannerStrategy } from './types'
import type { ScanResult } from '../types'

export class CapacitorScannerStrategy implements ScannerStrategy {
  public readonly id = 'capacitor-official'
  public readonly name = 'Capacitor 官方扫描'

  public async isSupported(): Promise<boolean> {
    // 官方插件同时支持原生和 Web (通过 getUserMedia)，所以总是认为它受支持。
    // 具体的环境检查（如摄像头权限）将在 scan 方法内部处理。
    const platform = (window as any).Capacitor?.getPlatform?.() || 'web'
    console.log(`CapacitorScannerStrategy: Platform=${platform}, Always supported=true`)
    return true
  }

  public async scan(options?: Partial<CapacitorBarcodeScannerOptions>): Promise<ScanResult> {
    try {
      // 首先检查并请求摄像头权限（使用 Capacitor Camera 插件的权限API）
      console.log('CapacitorScannerStrategy: Checking camera permission...')
      try {
        const permissionStatus = await Camera.checkPermissions()
        console.log('CapacitorScannerStrategy: Current permission status:', permissionStatus)

        if (permissionStatus.camera !== 'granted') {
          console.log('CapacitorScannerStrategy: Requesting camera permission...')
          const requestResult = await Camera.requestPermissions()
          console.log('CapacitorScannerStrategy: Permission request result:', requestResult)

          if (requestResult.camera !== 'granted') {
            return {
              success: false,
              result: '',
              cancelled: false,
              error: '摄像头权限被拒绝，请前往设置中开启权限'
            }
          }
        }
      } catch (error) {
        console.warn('CapacitorScannerStrategy: Permission check failed, proceeding anyway:', error)
        // 如果权限检查失败，继续尝试扫码，让扫码插件自己处理权限问题
      }

      // 构建一个包含所有必需默认值的完整 options 对象
      const scanOptions: CapacitorBarcodeScannerOptions = {
        hint: options?.hint || CapacitorBarcodeScannerTypeHint.ALL,
        scanInstructions: options?.scanInstructions || '请将二维码/条形码对准扫描框',
        scanButton: options?.scanButton ?? false,
        scanText: options?.scanText || '扫描',
        cameraDirection: options?.cameraDirection || CapacitorBarcodeScannerCameraDirection.BACK,
        scanOrientation:
          options?.scanOrientation || CapacitorBarcodeScannerScanOrientation.ADAPTIVE,
        android: {
          scanningLibrary:
            options?.android?.scanningLibrary ||
            CapacitorBarcodeScannerAndroidScanningLibrary.MLKIT,
          ...options?.android
        },
        web: {
          showCameraSelection: options?.web?.showCameraSelection ?? true,
          scannerFPS: options?.web?.scannerFPS || 10,
          ...options?.web
        },
        ...options // 用传入的 options 覆盖默认值
      }

      console.log('CapacitorScannerStrategy: Starting scan with options:', scanOptions)
      const result = await CapacitorBarcodeScanner.scanBarcode(scanOptions)
      console.log('CapacitorScannerStrategy: Scan result received:', result)

      if (result.ScanResult && result.ScanResult.trim() !== '') {
        return {
          success: true,
          result: result.ScanResult,
          cancelled: false
        }
      } else {
        return {
          success: false,
          result: '',
          cancelled: true
        }
      }
    } catch (err: any) {
      console.error('Capacitor 扫码失败:', err)

      let errorMessage = '扫码失败'
      if (err instanceof Error) {
        errorMessage = err.message
      } else if (typeof err === 'string') {
        errorMessage = err
      }

      if (errorMessage.toLowerCase().includes('cancelled')) {
        return {
          success: false,
          cancelled: true,
          error: '用户取消了扫描'
        }
      }

      return {
        success: false,
        cancelled: false,
        error: errorMessage
      }
    }
  }
}
