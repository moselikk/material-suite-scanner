import { onMounted, onUnmounted } from 'vue'
import mitt from 'mitt'
import { scannerManager } from './scanner.manager'
import type { ScanEvents, ScanResult, ScanResultHandler } from './types'

// 事件发射器保持不变，用于解耦 UI 和扫码结果
const emitter = mitt<ScanEvents>()

// 将结果处理器设置移至函数外部，确保只执行一次
scannerManager.setResultHandler((result: ScanResult) => {
  emitter.emit('scan:result', result)
})

/**
 * 供 Vue 组件使用的 Composable
 */
export function useScanner() {
  /**
   * 开始一次性的、模态化的扫码
   * @description 会自动选择最佳可用策略来执行扫码。
   */
  const start = async (options?: any, handler?: (result: ScanResult) => void): Promise<void> => {
    let strategy
    if (options?.strategyId) {
      strategy = scannerManager.getStrategyById(options.strategyId)
    } else {
      strategy = scannerManager.getBestStrategy('single')
    }

    if (!strategy) {
      const errorResult: ScanResult = { success: false, error: '没有可用的扫码方式' }
      emitter.emit('scan:result', errorResult)
      return
    }

    try {
      console.log(`使用策略进行模态扫描: ${strategy.name}`)
      const result = await strategy.scan(options)
      if (handler) {
        handler(result)
        return
      }
      emitter.emit('scan:result', result)
    } catch (error: any) {
      emitter.emit('scan:result', { success: false, error: error.message })
    }
  }

  /**
   * 监听所有扫码方式（模态或组件）产生的结果
   * @description 在组件挂载时注册回调，卸载时自动移除。
   * @param handler - 处理扫码结果的回调函数。
   */
  const onResult = (handler: ScanResultHandler) => {
    onMounted(() => {
      emitter.on('scan:result', handler)
    })

    onUnmounted(() => {
      emitter.off('scan:result', handler)
    })
  }

  return {
    start,
    onResult
  }
}
