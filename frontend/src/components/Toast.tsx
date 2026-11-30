import { useCallback, useEffect, useRef, useState } from 'react'

/** 화면 아래에 잠깐 떴다 사라지는 안내 문구 */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const showToast = useCallback((text: string) => {
    setMessage(text)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMessage(null), 2200)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const toast = message ? (
    <div className="toast" role="status">
      {message}
    </div>
  ) : null

  return { toast, showToast }
}
