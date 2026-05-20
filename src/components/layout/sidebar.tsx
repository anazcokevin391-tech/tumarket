'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard, Package, ShoppingCart, BarChart2,
  Calculator, Settings, LogOut, Store, X, Menu
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { Role } from '@/lib/types'

interface NavItem {
  href: string
  label: string
  icon: React.ElementType
  roles: Role[]
}

const navItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'supervisor', 'cajero'] },
  { href: '/pos', label: 'Punto de Venta', icon: ShoppingCart, roles: ['admin', 'supervisor', 'cajero'] },
  { href: '/products', label: 'Productos', icon: Package, roles: ['admin', 'supervisor'] },
  { href: '/sales', label: 'Ventas', icon: BarChart2, roles: ['admin', 'supervisor', 'cajero'] },
  { href: '/margin-calculator', label: 'Calculadora', icon: Calculator, roles: ['admin', 'supervisor'] },
  { href: '/settings', label: 'Configuración', icon: Settings, roles: ['admin'] },
]

interface SidebarProps {
  role: Role
  fullName: string
}

export function Sidebar({ role, fullName }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const allowed = navItems.filter((item) => item.roles.includes(role))

  const NavContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-5 border-b border-emerald-700">
        <div className="flex items-center justify-center w-9 h-9 bg-white rounded-lg">
          <Store className="h-5 w-5 text-emerald-700" />
        </div>
        <div>
          <p className="text-white font-bold text-base leading-tight">TúMarket</p>
          <p className="text-emerald-200 text-xs">Región del Biobío</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {allowed.map((item) => {
          const Icon = item.icon
          const active = pathname === item.href || pathname.startsWith(item.href + '/')
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                active
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-emerald-100 hover:bg-emerald-700 hover:text-white'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      <div className="px-3 py-4 border-t border-emerald-700">
        <div className="px-3 py-2 mb-2">
          <p className="text-white text-sm font-medium truncate">{fullName}</p>
          <p className="text-emerald-300 text-xs capitalize">{role}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-100 hover:bg-emerald-700 hover:text-white transition-all"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-40 p-2 bg-emerald-700 text-white rounded-lg shadow"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 bg-emerald-800 shadow-xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 text-emerald-200 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <NavContent />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden lg:flex lg:flex-col lg:w-60 bg-emerald-800 shadow-lg shrink-0">
        <NavContent />
      </div>
    </>
  )
}
