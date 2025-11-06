import type { Component } from 'vue'
import type { ScanResult } from '../types'

export type WebCameraScanOptions = {
  embedded?: boolean
  container?: HTMLElement
}

/**
 * 定义了所有扫码策略必须遵循的统一接口。
 */
export interface ScannerStrategy {
  /**
   * 策略的唯一标识符，例如 'ml-kit', 'web-camera'。
   */
  readonly id: string

  /**
   * 策略的显示名称，用于在UI（如设置页面）中向用户展示。
   */
  readonly name: string

  /**
   * 检查当前环境是否支持此策略。
   * 例如，ML Kit 策略只在原生移动端可用。
   * @returns {Promise<boolean>} 如果支持则返回 true，否则返回 false。
   */
  isSupported(): Promise<boolean>

  /**
   * 执行一次性的、模态化的扫码操作。
   * @param options - (可选) 传递给具体策略的配置选项。
   * @returns {Promise<ScanResult>} 返回一个包含扫码结果的 Promise。
   */
  scan(options?: Record<string, any>): Promise<ScanResult>

  /**
   * (可选) 启动连续监听模式，适用于硬件扫码枪或后台扫描服务。
   * 如果策略不支持连续监听，则此方法不存在或抛出错误。
   * @param onResult - 扫描结果回调函数
   * @returns {() => void} 返回一个用于停止监听的函数
   */
  startContinuousListening?(onResult: (result: ScanResult) => void): Promise<() => void> | (() => void)

  /**
   * (可选) 获取一个用于内嵌式、连续扫码的 Vue 组件。
   * 如果策略不支持此模式，则此方法不存在或返回 undefined。
   * @returns {Component | undefined} 一个 Vue 组件定义。
   */
  getComponent?(): Component | undefined
}
