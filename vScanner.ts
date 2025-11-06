import type { Directive } from 'vue'
import { useScanner } from './useScanner'

interface ScanOptions {
  autoFocusNext?: boolean
}

const { start } = useScanner()

export const vScanner: Directive<HTMLElement, ScanOptions> = {
  mounted: (el, binding) => {
    const { autoFocusNext = true } = binding.value || {}
    const inputEl = el.querySelector('input') as HTMLInputElement
    const inputContent = el.querySelector('.t-input__content') as HTMLElement
    const nextInput = el.closest('.t-input')?.nextElementSibling?.querySelector('input')

    const clickHandler = () => {
      start({}, (result) => {
        inputEl.value = result.result || ''
        inputEl.dispatchEvent(new Event('input', { bubbles: true }))
        if (autoFocusNext && nextInput) {
          ;(nextInput as HTMLInputElement).focus()
        }
      })
    }

    const div = document.createElement('div')
    div.classList.add('t-input__wrap--suffix-icon')
    div.addEventListener('click', clickHandler)
    div.innerHTML = `
           <svg data-v-2381495e="" fill="none" viewBox="0 0 24 24" width="1em" height="1em" class="t-icon t-icon-scan" form-state="[object Object]" input-key="input2"><path fill="currentColor" d="M2 2H9V4H4V9H2V2ZM15 2H22V9H20V4H15V2ZM2 11H22V13H2V11ZM4 15V20H9V22H2V15H4ZM22 15V22H15V20H20V15H22Z"></path></svg>
        `
    if (inputContent && !el.querySelector('.t-input__wrap--suffix-icon')) {
      inputContent.appendChild(div)
    }
    ;(el as any)._scanIcon = div
    ;(el as any)._iconClickHandler = clickHandler
  },
  unmounted: (el: HTMLElement) => {
    const icon = (el as any)._scanIcon
    if (icon && (el as any)._iconClickHandler) {
      icon.removeEventListener('click', (el as any)._iconClickHandler)
      icon.remove()
    }
  }
}
