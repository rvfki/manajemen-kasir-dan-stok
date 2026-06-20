import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/auth'
import { createTransaction } from '@/lib/services/transactionService'

export async function POST(request: NextRequest) {
  const currentUser = getUserFromRequest(request)
  if (!currentUser) {
    return NextResponse.json(
      { success: false, message: 'Tidak terautentikasi.', data: null },
      { status: 401 }
    )
  }

  let body: {
    customer_id?: number | null
    discount_amount?: number
    notes?: string | null
    items?: { product_id: number; quantity: number; selling_price: number }[]
  }

  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, message: 'Request body tidak valid.', errors: {} },
      { status: 422 }
    )
  }

  const { customer_id, discount_amount = 0, notes, items } = body

  // Validate items
  if (!items || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json(
      {
        success: false,
        message: 'Validasi gagal.',
        errors: { items: 'Items transaksi wajib diisi dan tidak boleh kosong.' },
      },
      { status: 422 }
    )
  }

  for (let i = 0; i < items.length; i++) {
    const item = items[i]
    const errors: Record<string, string> = {}
    if (!item.product_id || typeof item.product_id !== 'number') {
      errors[`items.${i}.product_id`] = 'product_id wajib diisi.'
    }
    if (!item.quantity || item.quantity <= 0) {
      errors[`items.${i}.quantity`] = 'quantity harus lebih dari 0.'
    }
    if (item.selling_price === undefined || item.selling_price < 0) {
      errors[`items.${i}.selling_price`] = 'selling_price tidak valid.'
    }
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { success: false, message: 'Validasi gagal.', errors },
        { status: 422 }
      )
    }
  }

  if (discount_amount < 0) {
    return NextResponse.json(
      {
        success: false,
        message: 'Validasi gagal.',
        errors: { discount_amount: 'Diskon tidak boleh negatif.' },
      },
      { status: 422 }
    )
  }

  try {
    const transaction = await createTransaction(currentUser.id, {
      customer_id,
      discount_amount,
      notes,
      items,
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Transaksi berhasil dibuat.',
        data: transaction,
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof Error) {
      // Validation errors from service (price/stock)
      return NextResponse.json(
        { success: false, message: error.message, errors: { items: error.message } },
        { status: 422 }
      )
    }
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan server.', data: null },
      { status: 500 }
    )
  }
}
