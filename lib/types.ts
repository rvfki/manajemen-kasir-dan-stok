// ─── Shared TypeScript types ──────────────────────────────────────────────────

export interface User {
  id: number
  name: string
  email: string
  role: 'owner' | 'employee'
  createdAt?: string
  updatedAt?: string
}

export interface Product {
  id: number
  name: string
  barcode?: string | null
  size?: string | null
  colorCode?: string | null
  costPrice: number
  minPrice: number
  sellingPrice: number
  stock: number
  unit: string
  imagePath?: string | null
  stockMinThreshold: number
  location?: ProductLocation | null
  createdAt?: string
  updatedAt?: string
}

export interface ProductLocation {
  id: number
  productId: number
  coordinateTag?: string | null
  imagePath?: string | null
  createdAt?: string
  updatedAt?: string
}

export interface Customer {
  id: number
  name: string
  phone?: string | null
  isSpecial: boolean
  createdAt?: string
  updatedAt?: string
}

export interface Transaction {
  id: number
  customerId?: number | null
  userId: number
  status: 'pending' | 'approved'
  totalAmount: number
  discountAmount: number
  finalAmount: number
  notes?: string | null
  transactionDate: string
  customer?: Customer | null
  user?: Pick<User, 'id' | 'name' | 'email' | 'role'>
  items?: TransactionItem[]
  createdAt?: string
  updatedAt?: string
}

export interface TransactionItem {
  id: number
  transactionId: number
  productId: number
  quantity: number
  sellingPrice: number
  minPrice: number
  subtotal: number
  product?: Product
}

export interface StockPrediction {
  productId: number
  productName: string
  currentStock: number
  dailySalesAverage: number
  estimatedRemainingDays: number | string
  isCritical: boolean
}

export interface DailyReport {
  date: string
  totalOmset: number
  totalProfit: number
  totalTransactions: number
}

export interface NotificationSummary {
  dailyReport: DailyReport
  criticalStock: StockPrediction[]
}

// Cart item used in POS page
export interface CartItem {
  product: Product
  quantity: number
  sellingPrice: number
  subtotal: number
}

// Generic API response envelope
export interface ApiResponse<T = unknown> {
  success: boolean
  message: string
  data: T
}
