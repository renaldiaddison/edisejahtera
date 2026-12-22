import { describe, it, expect, vi } from 'vitest'
import { updateItemAvgBuyPrice } from './stock'

function mockTx(inTransactions: { quantity: number; price: number }[]) {
  return {
    itemStockTransaction: { findMany: vi.fn().mockResolvedValue(inTransactions) },
    item: { update: vi.fn().mockImplementation(async (args) => args) },
  }
}

describe('updateItemAvgBuyPrice', () => {
  it('queries only IN transactions for the item', async () => {
    const tx = mockTx([])
    await updateItemAvgBuyPrice(tx, 7)
    expect(tx.itemStockTransaction.findMany).toHaveBeenCalledWith({
      where: { itemId: 7, type: 'IN' },
    })
  })

  it('sets the quantity-weighted average buy price', async () => {
    const tx = mockTx([
      { quantity: 10, price: 1000 },
      { quantity: 30, price: 2000 },
    ])
    await updateItemAvgBuyPrice(tx, 1)
    // (10*1000 + 30*2000) / 40 = 1750
    expect(tx.item.update).toHaveBeenCalledWith({ where: { id: 1 }, data: { buyPrice: 1750 } })
  })

  it('rounds the average up', async () => {
    const tx = mockTx([
      { quantity: 1, price: 100 },
      { quantity: 2, price: 101 },
    ])
    await updateItemAvgBuyPrice(tx, 1)
    // 302 / 3 = 100.67 -> 101
    expect(tx.item.update).toHaveBeenCalledWith({ where: { id: 1 }, data: { buyPrice: 101 } })
  })

  it('handles Decimal-like string values', async () => {
    const tx = mockTx([{ quantity: '4', price: '2500.50' } as any])
    await updateItemAvgBuyPrice(tx, 1)
    expect(tx.item.update).toHaveBeenCalledWith({ where: { id: 1 }, data: { buyPrice: 2501 } })
  })

  it('sets 0 when there are no IN transactions', async () => {
    const tx = mockTx([])
    await updateItemAvgBuyPrice(tx, 3)
    expect(tx.item.update).toHaveBeenCalledWith({ where: { id: 3 }, data: { buyPrice: 0 } })
  })
})
