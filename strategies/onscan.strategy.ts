import type { ScannerStrategy } from "./types";
import type { ScanResult } from "../types";
import onScan from "onscan.js";
import { Capacitor } from "@capacitor/core";

/**
 * 基于onscan.js的硬件扫码枪策略
 * 适用于键盘模式的硬件扫码枪
 */
export class OnScanStrategy implements ScannerStrategy {
  readonly id = "onscan";
  readonly name = "硬件扫码枪 (键盘模式)";

  private stopListening: (() => void) | null = null;
  private isAttached = false;

  async isSupported(): Promise<boolean> {
    // 在浏览器环境中支持onscan.js
    return !Capacitor.isNativePlatform();
  }

  /**
   * 启动持续监听onscan.js扫码事件
   * @param onResult 结果回调函数
   * @returns 返回停止监听的函数
   */
  startContinuousListening(onResult: (result: ScanResult) => void): () => void {
    if (this.stopListening) {
      this.stopListening();
      this.stopListening = null;
    }

    try {
      // 初始化onscan.js
      onScan.attachTo(document, {
        ignoreIfFocusOn: true,
        suffixKeyCodes: [13], // enter键作为结束符
        reactToPaste: true, // 支持粘贴模式
        minLength: 1, // 最小长度
        onScan: (scannedCode: string, _quantity: number) => {
          // console.log('OnScan detected:', scannedCode, 'x', quantity)
          onResult({
            success: true,
            result: scannedCode,
          });
        },
        onScanError: (debugData: any) => {
          // console.warn('OnScan error:', debugData)
          onResult({
            success: false,
            error: `扫码错误: ${debugData?.message || "未知错误"}`,
          });
        },
        onKeyDetect: (keyCode: number, event: KeyboardEvent) => {
          // 调试用：输出所有按键事件
          if (this.getOptions()?.debug) {
            console.log("Key detected:", keyCode, event.key);
          }
        },
      });

      this.isAttached = true;
      console.log("OnScanStrategy: Continuous listening started");

      // 设置停止监听函数
      this.stopListening = () => {
        if (this.isAttached) {
          onScan.detachFrom(document);
          this.isAttached = false;
        }
        this.stopListening = null;
      };

      // 返回停止监听函数
      return this.stopListening;
    } catch (error) {
      console.error(
        "OnScanStrategy: Failed to start continuous listening:",
        error
      );
      return () => {};
    }
  }
  async scan(): Promise<ScanResult> {
    // 对于硬件扫码枪，通常使用持续监听模式
    // 这里返回一个模拟结果，实际使用应该使用持续监听
    return {
      success: true,
      result: "请使用持续监听模式获取扫码结果",
    };
  }

  getComponent() {
    // 硬件扫码枪不需要UI组件
    return undefined;
  }

  /**
   * 获取配置选项
   */
  private getOptions() {
    // 可以从全局配置或localStorage获取选项
    try {
      const options = localStorage.getItem("scanner-options");
      return options ? JSON.parse(options) : {};
    } catch {
      return {};
    }
  }
}
