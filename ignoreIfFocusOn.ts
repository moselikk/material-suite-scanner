/**
 * 判断当前是否有聚焦的可输入元素
 * 可输入元素包括：
 * - input（排除 type=button/checkbox 等非输入类型）
 * - textarea
 * - contentEditable=true 的元素
 */
export function hasFocusedInputElement(): boolean {
  try {
    let active: Element | null = document.activeElement

    // 如果当前是 iframe，递归检查内部 document
    while (active && active.tagName === 'IFRAME') {
      const iframe = active as HTMLIFrameElement
      try {
        if (iframe.contentDocument) {
          active = iframe.contentDocument.activeElement
        } else {
          break
        }
      } catch {
        // 跨域 iframe 无法访问，退出
        break
      }
    }

    if (!active) return false
    if (active === document.body || active === document.documentElement) {
      return false
    }

    // 检查 input
    if (active instanceof HTMLInputElement) {
      const nonTextTypes = new Set([
        'button',
        'checkbox',
        'radio',
        'submit',
        'reset',
        'file',
        'color',
        'image',
        'range',
        'hidden'
      ])
      return !nonTextTypes.has(active.type)
    }

    // 检查 textarea
    if (active instanceof HTMLTextAreaElement) {
      return true
    }

    // 检查 contentEditable
    if (active instanceof HTMLElement && active.isContentEditable) {
      return true
    }

    return false
  } catch {
    return false
  }
}
