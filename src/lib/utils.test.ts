import { describe, it, expect } from 'vitest'
import { Prisma } from '@prisma/client'
import {
  convertDecimalStrings,
  decimalToPercentString,
  decimalToPercentString2,
  formatDate,
  monthToString,
  numberToRupiahWords,
} from './utils'

describe('numberToRupiahWords', () => {
  it.each([
    [0, ' rupiah'],
    [1, 'satu rupiah'],
    [11, 'sebelas rupiah'],
    [12, 'dua belas rupiah'],
    [19, 'sembilan belas rupiah'],
    [20, 'dua puluh rupiah'],
    [45, 'empat puluh lima rupiah'],
    [100, 'seratus rupiah'],
    [115, 'seratus lima belas rupiah'],
    [250, 'dua ratus lima puluh rupiah'],
    [1000, 'seribu rupiah'],
    [1500, 'seribu lima ratus rupiah'],
    [2000, 'dua ribu rupiah'],
    [12345, 'dua belas ribu tiga ratus empat puluh lima rupiah'],
    [100000, 'seratus ribu rupiah'],
    [1000000, 'satu juta rupiah'],
    [2500000, 'dua juta lima ratus ribu rupiah'],
    [1000000000, 'satu milyar rupiah'],
    [1000000000000, 'satu trilyun rupiah'],
  ])('%i -> %s', (n, expected) => {
    expect(numberToRupiahWords(n)).toBe(expected)
  })

  it('collapses whitespace in compound numbers', () => {
    expect(numberToRupiahWords(1001001)).toBe('satu juta seribu satu rupiah')
  })
})

describe('convertDecimalStrings', () => {
  it('converts Decimal fields to numbers, including nested arrays', () => {
    const input = {
      id: 1,
      total: new Prisma.Decimal('1234.50'),
      details: [{ price: new Prisma.Decimal('10.25'), name: 'a' }],
    }
    const out = convertDecimalStrings(input)
    expect(out).toEqual({ id: 1, total: 1234.5, details: [{ price: 10.25, name: 'a' }] })
  })

  it('handles top-level arrays', () => {
    expect(convertDecimalStrings([{ p: new Prisma.Decimal(3) }])).toEqual([{ p: 3 }])
  })

  it('passes through primitives and null', () => {
    expect(convertDecimalStrings(null)).toBeNull()
    expect(convertDecimalStrings(5)).toBe(5)
  })
})

describe('formatDate', () => {
  it('splits a date into Indonesian display parts', () => {
    expect(formatDate(new Date(2024, 2, 5))).toEqual({
      day: 5,
      dayPadded: '05',
      month: 2,
      monthName: 'Maret',
      year: 2024,
    })
  })
})

describe('monthToString', () => {
  it('maps 1-based month numbers to Indonesian names', () => {
    expect(monthToString(1)).toBe('Januari')
    expect(monthToString(12)).toBe('Desember')
  })
})

describe('percent helpers', () => {
  it('decimalToPercentString', () => {
    expect(decimalToPercentString(0.12)).toBe('12.00%')
    expect(decimalToPercentString(0.5, 0)).toBe('50%')
  })

  it('decimalToPercentString2', () => {
    expect(decimalToPercentString2(11, 12)).toBe('91.67%')
    expect(decimalToPercentString2(12, 100, 1)).toBe('12.0%')
  })
})
