import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmButton } from './ConfirmButton'

const onConfirm = vi.fn(async () => {})
beforeEach(() => {
  onConfirm.mockClear()
  vi.useFakeTimers({ toFake: ['performance'] })
  render(<ConfirmButton onConfirm={onConfirm} />)
})
afterEach(() => { vi.useRealTimers() })

const press = () => userEvent.click(screen.getByRole('button'))

it('더블클릭으로는 확인 단계를 건너뛰지 않는다', async () => {
  await userEvent.dblClick(screen.getByRole('button', { name: '삭제' }))
  expect(onConfirm).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: '정말 삭제' })).toBeInTheDocument()
})

it('빠르게 계속 눌러도 삭제하지 않는다', async () => {
  for (let i = 0; i < 5; i++) {
    await press()
    vi.advanceTimersByTime(300)
  }
  expect(onConfirm).not.toHaveBeenCalled()
})

it('간격을 두고 다시 누르면 한 번 삭제한다', async () => {
  await press()
  expect(onConfirm).not.toHaveBeenCalled()
  vi.advanceTimersByTime(500)
  await press()
  expect(onConfirm).toHaveBeenCalledTimes(1)
})
