import { describe, it, expect } from 'vitest'
import {
  customerSchema,
  invoiceBackendSchema,
  itemBackendSchema,
  salesReportBackendSchema,
  stockTransactionBackendSchema,
} from './validations'

const validBranch = { address: 'Jl. Merdeka 1', phone: '(021) 555-1234', email: '' }

describe('customerSchema', () => {
  it('accepts a customer with one branch', () => {
    expect(customerSchema.safeParse({ name: 'PT A', npwp: '01.234', branches: [validBranch] }).success).toBe(true)
  })

  it('requires at least one branch', () => {
    expect(customerSchema.safeParse({ name: 'PT A', npwp: '01.234', branches: [] }).success).toBe(false)
  })

  it('rejects invalid phone and email', () => {
    const bad = (b: object) =>
      customerSchema.safeParse({ name: 'PT A', npwp: '1', branches: [{ ...validBranch, ...b }] }).success
    expect(bad({ phone: 'abc' })).toBe(false)
    expect(bad({ email: 'not-an-email' })).toBe(false)
    expect(bad({ email: 'a@b.co' })).toBe(true)
  })
})

describe('itemBackendSchema', () => {
  const item = { name: 'Baut', unit: 'pcs', sellPrice: 100, buyPrice: 80, stockQuantity: 5 }

  it('accepts a valid item', () => {
    expect(itemBackendSchema.safeParse(item).success).toBe(true)
  })

  it('rejects negative prices and fractional/negative stock', () => {
    expect(itemBackendSchema.safeParse({ ...item, sellPrice: -1 }).success).toBe(false)
    expect(itemBackendSchema.safeParse({ ...item, buyPrice: -1 }).success).toBe(false)
    expect(itemBackendSchema.safeParse({ ...item, stockQuantity: 1.5 }).success).toBe(false)
    expect(itemBackendSchema.safeParse({ ...item, stockQuantity: -1 }).success).toBe(false)
  })
})

describe('invoiceBackendSchema', () => {
  const invoice = {
    invoiceNumber: '031/XII/2023',
    customerId: 1,
    date: '2023-12-01',
    deliveryNoteBranchId: 1,
    invoiceBranchId: 2,
    subtotal: 1200,
    dpp: 1100,
    dppRateNumerator: 11,
    dppRateDenominator: 12,
    taxRateNumerator: 12,
    taxRateDenominator: 100,
    ppn: 132,
    total: 1332,
    invoiceDetails: [{ itemId: 1, quantity: 2, price: 600, unit: 'pcs', subtotal: 1200 }],
  }

  it('accepts a valid invoice', () => {
    expect(invoiceBackendSchema.safeParse(invoice).success).toBe(true)
  })

  it.each(['31/XII/2023', '031/XIII/2023', '031/12/2023', '031/XII/23', 'abc'])(
    'rejects invoice number %s',
    (invoiceNumber) => {
      expect(invoiceBackendSchema.safeParse({ ...invoice, invoiceNumber }).success).toBe(false)
    },
  )

  it('requires at least one detail with a whole positive quantity', () => {
    expect(invoiceBackendSchema.safeParse({ ...invoice, invoiceDetails: [] }).success).toBe(false)
    const withQty = (quantity: number) =>
      invoiceBackendSchema.safeParse({ ...invoice, invoiceDetails: [{ ...invoice.invoiceDetails[0], quantity }] })
        .success
    expect(withQty(0)).toBe(false)
    expect(withQty(1.5)).toBe(false)
  })
})

describe('salesReportBackendSchema', () => {
  it('coerces query-string values', () => {
    expect(salesReportBackendSchema.parse({ month: '3', year: '2024' })).toEqual({ month: 3, year: 2024 })
  })

  it('allows year alone or nothing', () => {
    expect(salesReportBackendSchema.safeParse({ year: '2024' }).success).toBe(true)
    expect(salesReportBackendSchema.safeParse({}).success).toBe(true)
  })

  it('requires year when month is given', () => {
    const result = salesReportBackendSchema.safeParse({ month: '3' })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].path).toEqual(['year'])
  })

  it('rejects out-of-range months', () => {
    expect(salesReportBackendSchema.safeParse({ month: '13', year: '2024' }).success).toBe(false)
    expect(salesReportBackendSchema.safeParse({ month: '0', year: '2024' }).success).toBe(false)
  })
})

describe('stockTransactionBackendSchema', () => {
  const tx = { itemId: 1, type: 'IN', quantity: 5, price: 100 }

  it('accepts IN and OUT', () => {
    expect(stockTransactionBackendSchema.safeParse(tx).success).toBe(true)
    expect(stockTransactionBackendSchema.safeParse({ ...tx, type: 'OUT' }).success).toBe(true)
  })

  it('rejects unknown types, zero quantity and negative price', () => {
    expect(stockTransactionBackendSchema.safeParse({ ...tx, type: 'ADJUST' }).success).toBe(false)
    expect(stockTransactionBackendSchema.safeParse({ ...tx, quantity: 0 }).success).toBe(false)
    expect(stockTransactionBackendSchema.safeParse({ ...tx, price: -1 }).success).toBe(false)
  })
})
