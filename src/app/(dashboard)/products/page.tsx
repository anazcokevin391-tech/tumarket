import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { ProductsClient } from '@/components/products/products-client'

export default async function ProductsPage() {
  const supabase = await createClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
  if (!profile || !['admin', 'supervisor'].includes(profile.role)) redirect('/dashboard')

  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase
      .from('products')
      .select('*, category:categories(id, name)')
      .order('name'),
    supabase.from('categories').select('*').order('name'),
  ])

  return (
    <ProductsClient
      initialProducts={products || []}
      categories={categories || []}
      role={profile.role as 'admin' | 'supervisor'}

    />
  )
}
