import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LongtermAllocation } from './LongtermAllocation';
import type { Stock } from '../types/stock';

const stock = (id: string, current_price: number, quantity: number): Stock => ({
  id, user_id: 'u', ticker: id, company_name: id, group: 'longterm', price_threshold: null, price_protect: null,
  current_price, dividend: null, invested_amount: 100, quantity, peak_price: null, sort_order: 0, created_at: '', updated_at: '',
});
// Mặc định nhập 10 triệu, 50/50, chưa giữ gì ⇒ A 500 cổ × 10.000, B 250 cổ × 20.000.
const stocks = [stock('A', 10, 0), stock('B', 20, 0)];

function dung(onBuy = vi.fn().mockResolvedValue({ recorded: ['A', 'B'], failed: [] })) {
  render(<LongtermAllocation stocks={stocks} saved={{ A: 50, B: 50 }} onSave={vi.fn()} onBuy={onBuy} />);
  return onBuy;
}
const nutMua = () => screen.queryByRole('button', { name: /^Đã mua/ });

describe('LongtermAllocation — nút Đã mua', () => {
  afterEach(() => vi.restoreAllMocks());

  it('xác nhận ⇒ ghi đúng số cổ, giá, tiền (nghìn đồng) rồi xoá số tiền để không ghi hai lần', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const onBuy = dung();
    fireEvent.click(nutMua() as HTMLElement);
    expect(await screen.findByText(/Đã ghi mua 2 mã/)).toBeInTheDocument();
    expect(onBuy.mock.calls[0][0]).toMatchObject([
      { stock: { id: 'A' }, input: { side: 'BUY', quantity: 500, price_thousand: 10, amount_thousand: 5000 } },
      { stock: { id: 'B' }, input: { side: 'BUY', quantity: 250, price_thousand: 20, amount_thousand: 5000 } },
    ]);
    expect(nutMua()).toBeNull();
  });

  it('huỷ xác nhận ⇒ không ghi gì', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const onBuy = dung();
    fireEvent.click(nutMua() as HTMLElement);
    expect(onBuy).not.toHaveBeenCalled();
  });

  it('ghi được một phần ⇒ nói rõ mã nào đã ghi, mã nào chưa', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    dung(vi.fn().mockResolvedValue({ recorded: ['A'], failed: [{ ticker: 'B', message: 'mất mạng' }] }));
    fireEvent.click(nutMua() as HTMLElement);
    expect(await screen.findByText(/Đã ghi A\. CHƯA ghi được B \(250 cổ\): mất mạng/)).toBeInTheDocument();
    expect(nutMua()).toBeNull();
  });
});
