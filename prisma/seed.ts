import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Mulai seeding database...')

  // ── Users ──────────────────────────────────────────────────────────────────
  const hashedPassword = await bcrypt.hash('password', 12)

  const owner = await prisma.user.upsert({
    where: { email: 'owner@toko.com' },
    update: {},
    create: {
      name: 'Ci Ali',
      email: 'owner@toko.com',
      password: hashedPassword,
      role: 'owner',
    },
  })

  const employee = await prisma.user.upsert({
    where: { email: 'employee@toko.com' },
    update: {},
    create: {
      name: 'Karyawan',
      email: 'employee@toko.com',
      password: hashedPassword,
      role: 'employee',
    },
  })

  console.log(`✅ Users dibuat: ${owner.name} (owner), ${employee.name} (employee)`)

  // ── Products ───────────────────────────────────────────────────────────────
  const products = [
    {
      name: 'Pipa PVC',
      barcode: 'PVC-001',
      size: '3/4 inch',
      colorCode: null,
      costPrice: 18000,
      minPrice: 20000,
      sellingPrice: 25000,
      stock: 150,
      unit: 'batang',
      stockMinThreshold: 20,
    },
    {
      name: 'Semen Portland',
      barcode: 'SEM-001',
      size: '50 kg',
      colorCode: null,
      costPrice: 55000,
      minPrice: 60000,
      sellingPrice: 70000,
      stock: 80,
      unit: 'sak',
      stockMinThreshold: 15,
    },
    {
      name: 'Cat Tembok',
      barcode: 'CAT-001',
      size: '5 kg',
      colorCode: '#FFFFFF',
      costPrice: 85000,
      minPrice: 90000,
      sellingPrice: 110000,
      stock: 45,
      unit: 'kaleng',
      stockMinThreshold: 10,
    },
    {
      name: 'Bata Merah',
      barcode: 'BTA-001',
      size: 'Standard',
      colorCode: null,
      costPrice: 700,
      minPrice: 800,
      sellingPrice: 1000,
      stock: 2000,
      unit: 'pcs',
      stockMinThreshold: 200,
    },
    {
      name: 'Pasir Bangunan',
      barcode: 'PSR-001',
      size: null,
      colorCode: null,
      costPrice: 180000,
      minPrice: 200000,
      sellingPrice: 250000,
      stock: 30,
      unit: 'kubik',
      stockMinThreshold: 5,
    },
  ]

  for (const productData of products) {
    const product = await prisma.product.upsert({
      where: { barcode: productData.barcode },
      update: {},
      create: productData,
    })
    console.log(`✅ Produk dibuat: ${product.name} (stok: ${product.stock} ${product.unit})`)
  }

  // ── Customers ──────────────────────────────────────────────────────────────
  const customers = [
    {
      name: 'Pak Budi Santoso',
      phone: '081234567890',
      isSpecial: true,
    },
    {
      name: 'Ibu Sari Dewi',
      phone: '082345678901',
      isSpecial: false,
    },
    {
      name: 'Pak Hendra Wijaya',
      phone: '083456789012',
      isSpecial: true,
    },
  ]

  for (const customerData of customers) {
    // Use findFirst + create instead of upsert since there's no unique on phone/name
    const existing = await prisma.customer.findFirst({
      where: { name: customerData.name },
    })

    if (!existing) {
      const customer = await prisma.customer.create({ data: customerData })
      console.log(
        `✅ Pelanggan dibuat: ${customer.name} (${customer.isSpecial ? 'spesial' : 'reguler'})`
      )
    } else {
      console.log(`⏭️  Pelanggan sudah ada: ${existing.name}`)
    }
  }

  console.log('\n🎉 Seeding selesai!')
}

main()
  .catch((e) => {
    console.error('❌ Seeding gagal:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
