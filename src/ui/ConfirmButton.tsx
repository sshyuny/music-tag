import { useRef, useState } from 'react'

const CONFIRM_DELAY_MS = 500

/** 브라우저 확인창 대신 버튼을 한 번 더 누르게 한다. 더블클릭·연타는 확인으로 보지 않는다 */
export function ConfirmButton({ label = '삭제', onConfirm }: { label?: string; onConfirm(): Promise<void> }) {
  const [armed, setArmed] = useState(false)
  const lastClickAt = useRef(0)

  const handleClick = () => {
    const now = performance.now()
    const deliberate = now - lastClickAt.current >= CONFIRM_DELAY_MS
    lastClickAt.current = now
    if (!armed) setArmed(true)
    else if (deliberate) void onConfirm()
  }

  return (
    <button type="button" className="danger" onClick={handleClick} onBlur={() => setArmed(false)}>
      {armed ? '정말 삭제' : label}
    </button>
  )
}
