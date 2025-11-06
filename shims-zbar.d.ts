// shims-zbar.d.ts
declare global {
  interface Window {
    zbarWasm: {
      scanImageData(imageData: ImageData): Promise<any[]>
    }
  }
}

// 如果文件不是模块，需要加一个空的 export {}
export {}
