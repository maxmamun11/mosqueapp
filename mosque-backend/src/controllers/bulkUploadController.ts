import type { Request, Response, NextFunction } from 'express'
import { parse } from 'csv-parse/sync'
import bcrypt from 'bcryptjs'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'

const DEFAULT_PASSWORD = 'Member@123'

interface CSVRow {
  fullName: string
  phone: string
  email: string
  address?: string
  monthlyAmount: string
}

type RowStatus = 'created' | 'skipped' | 'failed'

interface RowResult {
  row: number
  fullName?: string
  email?: string
  status: RowStatus
  reason?: string
}

// ─── POST /api/admin/bulk-upload ──────────────────────────────────────────────
export async function bulkUploadMembers(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No CSV file provided' })
      return
    }

    const year = req.body.year ? Number(req.body.year) : new Date().getFullYear()
    if (isNaN(year) || year < 2020 || year > 2100) {
      res.status(400).json({ error: 'Invalid year' })
      return
    }

    // Parse CSV from memory buffer
    let rows: CSVRow[]
    try {
      rows = parse(req.file.buffer.toString('utf-8'), {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true, // handle UTF-8 BOM from Excel exports
      }) as CSVRow[]
    } catch (err) {
      res.status(400).json({ error: 'Could not parse CSV', detail: String(err) })
      return
    }

    if (rows.length === 0) {
      res.status(400).json({ error: 'CSV file is empty (no data rows)' })
      return
    }

    // Hash the default password once — reused for all rows
    const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10)

    let created = 0
    let skipped = 0
    let failed = 0
    const details: RowResult[] = []

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      const rowNum = i + 2 // row 1 is header

      // ── Validate required fields ──────────────────────────────────────────
      const fullName = row.fullName?.trim()
      const email = row.email?.trim().toLowerCase()
      const phone = row.phone?.trim()
      const amount = Number(row.monthlyAmount)

      if (!fullName) {
        failed++
        details.push({ row: rowNum, status: 'failed', reason: 'Missing fullName' })
        continue
      }
      if (!email || !email.includes('@')) {
        failed++
        details.push({ row: rowNum, fullName, status: 'failed', reason: 'Missing or invalid email' })
        continue
      }
      if (!phone) {
        failed++
        details.push({ row: rowNum, fullName, email, status: 'failed', reason: 'Missing phone' })
        continue
      }
      if (isNaN(amount) || amount <= 0) {
        failed++
        details.push({ row: rowNum, fullName, email, status: 'failed', reason: `Invalid monthlyAmount: "${row.monthlyAmount}"` })
        continue
      }

      // ── Skip duplicates ───────────────────────────────────────────────────
      const existing = await prisma.user.findUnique({ where: { email } })
      if (existing) {
        skipped++
        details.push({ row: rowNum, fullName, email, status: 'skipped', reason: 'Email already registered' })
        continue
      }

      // ── Create user + 12 monthly donor rows atomically ───────────────────
      try {
        await prisma.$transaction(async (tx) => {
          const user = await tx.user.create({
            data: {
              email,
              passwordHash,
              fullName,
              phone: phone || null,
              address: row.address?.trim() || null,
              role: 'member',
            },
          })

          await tx.monthlyDonor.createMany({
            data: Array.from({ length: 12 }, (_, m) => ({
              memberId: user.id,
              year,
              month: m + 1,
              amount: new Prisma.Decimal(amount),
              status: 'unpaid' as const,
            })),
          })
        })

        created++
        details.push({ row: rowNum, fullName, email, status: 'created' })
      } catch (err) {
        failed++
        const msg = err instanceof Error ? err.message : String(err)
        details.push({ row: rowNum, fullName, email, status: 'failed', reason: msg })
      }
    }

    res.status(200).json({
      summary: {
        total_rows: rows.length,
        created,
        skipped,
        failed,
        year,
        default_password: DEFAULT_PASSWORD,
        note: 'Ask members to change their password on first login.',
      },
      details,
    })
  } catch (err) {
    next(err)
  }
}
