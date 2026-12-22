import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }))
vi.mock('@/lib/prisma', () => ({ prisma: { invoice: { findMany } } }))

import { GET } from './route'

const call = async () => (await GET({} as any)).json()

describe('GET /api/invoices/generate-invoice-number', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2024, 2, 15)) // March 2024
    vi.spyOn(console, 'log').mockImplementation(() => {})
    findMany.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('starts at 001 when the month has no invoices', async () => {
    findMany.mockResolvedValue([])
    expect(await call()).toEqual({ invoiceNumber: '001/III/2024' })
  })

  it('continues after the highest sequence, not the count', async () => {
    findMany.mockResolvedValue([
      { invoiceNumber: '002/III/2024' },
      { invoiceNumber: '010/III/2024' },
      { invoiceNumber: '005/III/2024' },
    ])
    expect(await call()).toEqual({ invoiceNumber: '011/III/2024' })
  })

  it('ignores invoice numbers without a numeric prefix', async () => {
    findMany.mockResolvedValue([{ invoiceNumber: 'abc/III/2024' }, { invoiceNumber: '003/III/2024' }])
    expect(await call()).toEqual({ invoiceNumber: '004/III/2024' })
  })

  it('queries invoices dated within the current month', async () => {
    findMany.mockResolvedValue([])
    await call()
    const { where } = findMany.mock.calls[0][0]
    expect(where.date.gte).toEqual(new Date(2024, 2, 1))
    expect(where.date.lte).toEqual(new Date(2024, 2, 31))
  })

  it('returns 500 when the query fails', async () => {
    findMany.mockRejectedValue(new Error('db down'))
    const res = await GET({} as any)
    expect(res.status).toBe(500)
  })
})
