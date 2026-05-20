export type Role = 'admin' | 'supervisor' | 'cajero'

export interface Profile {
  id: string
  email: string
  full_name: string
  role: Role
  active: boolean
  created_at: string
}

export interface Category {
  id: string
  name: string
  created_at: string
}

export interface Product {
  id: string
  name: string
  sku: string | null
  category_id: string | null
  category?: Category
  purchase_price: number
  sale_price: number
  stock: number
  min_stock: number
  unit: string
  active: boolean
  created_at: string
  margin?: number
}

export interface Sale {
  id: string
  user_id: string
  profile?: Profile
  total: number
  subtotal: number
  payment_method: 'efectivo' | 'tarjeta' | 'transferencia'
  cash_received: number | null
  change_amount: number | null
  notes: string | null
  status: 'completed' | 'cancelled'
  created_at: string
  items?: SaleItem[]
}

export interface SaleItem {
  id: string
  sale_id: string
  product_id: string
  product_name: string
  quantity: number
  unit_price: number
  purchase_price: number
  subtotal: number
}

export interface CartItem {
  product: Product
  quantity: number
}

export interface DashboardStats {
  totalSalesToday: number
  totalRevenueToday: number
  totalProducts: number
  lowStockCount: number
  totalRevenueMonth: number
  marginMonth: number
}
