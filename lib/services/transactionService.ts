import { prisma } from '@/lib/prisma'

interface CreateTransactionItem {
  product_id: number
  quantity: number
  selling_price: number
}

interface CreateTransactionData {
  customer_id?: number | null
  discount_amount?: number
  notes?: string | null
  items: CreateTransactionItem[]
}

export async function createTransaction(userId: number, data: CreateTransactionData) {
  const { customer_id, discount_amount = 0, notes, items } = data

  const productIds = items.map((i) => i.product_id)
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  })

  const productMap = new Map(products.map((p) => [p.id, p]))

  for (const item of items) {
    const product = productMap.get(item.product_id)
    if (!product) {
      throw new Error(`Produk dengan ID ${item.product_id} tidak ditemukan.`)
    }
    if (item.selling_price < Number(product.minPrice)) {
      throw new Error(
        `Harga jual untuk produk "${product.name}" (Rp ${item.selling_price.toLocaleString('id-ID')}) ` +
          `tidak boleh kurang dari harga minimum (Rp ${Number(product.minPrice).toLocaleString('id-ID')}).`
      )
    }
    if (item.quantity > Number(product.stock)) {
      throw new Error(
        `Stok produk "${product.name}" tidak mencukupi. ` +
          `Stok tersedia: ${Number(product.stock)}, diminta: ${item.quantity}.`
      )
    }
  }

  const totalAmount = items.reduce(
    (sum, item) => sum + item.selling_price * item.quantity,
    0
  )
  const finalAmount = Math.max(0, totalAmount - discount_amount)

  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  const transaction = await prisma.$transaction(async (tx) => {
    const newTransaction = await tx.transaction.create({
      data: {
        userId,
        customerId: customer_id ?? null,
        status: 'approved',
        totalAmount,
        discountAmount: discount_amount,
        finalAmount,
        notes: notes ?? null,
        transactionDate: today,
        items: {
          create: items.map((item) => {
            const product = productMap.get(item.product_id)!
            return {
              productId: item.product_id,
              quantity: item.quantity,
              sellingPrice: item.selling_price,
              minPrice: Number(product.minPrice),
              subtotal: item.selling_price * item.quantity,
            }
          }),
        },
      },
      include: {
        items: { include: { product: { include: { location: true } } } },
        customer: true,
        user: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    })

    for (const item of items) {
      await tx.product.update({
        where: { id: item.product_id },
        data: { stock: { decrement: item.quantity } },
      })
    }

    return newTransaction
  })

  return transaction
}
