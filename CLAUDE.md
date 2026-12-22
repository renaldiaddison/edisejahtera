# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Internal inventory/invoicing app for PT. Edi Sejahtera (Indonesian business; UI labels, PDF text, month names and number-to-words are in Bahasa Indonesia, currency is IDR). Next.js 16 App Router + React 19 (React Compiler enabled), Prisma 6 on MySQL, Tailwind v4 + shadcn/ui (`src/components/ui`), zod v4 for validation, axios on the client.

## Commands

```bash
npm run dev       # next dev (uses .env.development)
npm run build     # next build (output: 'standalone')
npm run lint      # eslint
npx prisma generate
npx prisma migrate dev --name <name>   # create + apply a migration
npx prisma migrate deploy              # apply migrations (prod container runs this on start)
./deploy-prod.sh  # docker compose up -d --build (app on :8888 + mysql:8.0), reads .env.production
```

Tests use Vitest (`vitest.config.mts`, files are `src/**/*.test.ts` next to the code):

```bash
npm test                                   # run once
npm run test:watch                         # watch mode
npx vitest run src/lib/utils.test.ts       # single file
npx vitest run -t "numberToRupiahWords"    # by test name
```

No test touches a real database. Route tests mock `@/lib/prisma` with `vi.mock` (create mock fns via `vi.hoisted`). Functions that take a Prisma `tx` get a plain object stub.

Env: `prisma.config.ts` loads `.env.production` when `NODE_ENV=production`, otherwise `.env.development`; only `DATABASE_URL` is required. Pin Prisma to v6 (`prisma@6.19.0` in the Dockerfile; `.vscode` pins the extension to Prisma 6).

## Architecture

- **Pages** (`src/app/*/page.tsx`) are client components (`'use client'`) that call the REST routes in `src/app/api/**/route.ts` with axios. There are no server actions; all data access goes through API routes using the shared client in `src/lib/prisma.ts`.
- **List endpoints** share a pattern: `search`, `page`, `limit`, `all=true` query params, returning `{ data, metadata: { total, page, limit, totalPages } }`.
- **Decimals**: Prisma `Decimal` fields (prices, totals) must be passed through `convertDecimalStrings()` (`src/lib/utils.ts`) before `NextResponse.json`.
- **Validation** (`src/lib/validations.ts`): frontend form schemas (string-typed IDs from selects) and separate `*BackendSchema`s (numeric) used by API routes. Routes return 400 with `error.issues` on `ZodError`.
- **Types**: hand-written client-side interfaces live in `src/types/index.ts` (including a `TransactionType` enum mirroring the Prisma enum); API routes import Prisma types directly.

### Stock & pricing invariants

`Item.stockQuantity` is a denormalized cache of the `ItemStockTransaction` ledger (`IN`/`OUT`). Every route that changes stock must, inside a single `prisma.$transaction`, both update `stockQuantity` and write/adjust ledger rows:
- Creating an invoice decrements stock and writes `OUT` rows linked via `invoiceId` (stock is validated first). Updating/deleting an invoice reverts and re-applies these; invoice deletes cascade to details and linked transactions.
- Creating an item with initial stock writes an `IN` row; editing `stockQuantity` on an item writes an `IN`/`OUT` row for the diff.
- Editing/deleting a ledger row (`api/items/transactions/[id]`) reverts the old delta, applies the new one, and refuses to go negative.
- `Item.buyPrice` is the ceil'd weighted average of all `IN` transactions; call `updateItemAvgBuyPrice(tx, itemId)` (`src/lib/stock.ts`) after any change to `IN` rows. `sellPrice` is the list price; `InvoiceDetail.price` snapshots the price at sale time.

### Invoices

- Invoice number format is `NNN/ROMAN_MONTH/YYYY` (e.g. `031/XII/2023`), enforced by regex; `api/invoices/generate-invoice-number` returns the next sequence for the current month.
- Tax: DPP = subtotal × 11/12, PPN = DPP × 12% (`src/lib/constants.ts`). Rates are stored per invoice as numerator/denominator so old invoices keep their rates; `InvoiceForm.tsx` computes totals client-side and the API stores what it receives.
- Each invoice references two `CustomerBranch`es: `invoiceBranch` and `deliveryNoteBranch`.

### Documents, export & backup

- PDFs (invoice, delivery note, goods-received note, item print) are generated server-side with jsPDF + jspdf-autotable under `api/invoices/[id]/*` and `api/items/print`. Shared helpers in `src/lib/pdf.ts` (company header, customer block, signature); company details and table styles in `src/lib/constants.ts`.
- `src/lib/fonts.ts` holds Calibri fonts as huge base64 strings (several MB): don't read or cat it, grep with care.
- Excel output uses exceljs (`api/items/export`, `api/items/print/excel`).
- `api/backup` zips every table in `src/lib/backupTables.ts` as JSON + XLSX. `api/import` **wipes all tables** and restores from that zip's JSON. When adding a model, add it to `backupTables.ts` and to both the delete order and insert order in `api/import/route.ts`.
