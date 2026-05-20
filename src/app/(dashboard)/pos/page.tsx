import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { POSClient } from '@/components/pos/pos-client'

export default async function POSPage() {
  const supabase = await createClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) redirect('/login')

  const { data: products } = await supabase
    .from('products')
    .select('*, category:categories(id, name)')
    .eq('active', true)
    .gt('stock', 0)
    .order('name')

  const { data: categories } = await supabase
    .from('categories')
    .select('*')
    .order('name')

  return (
    <POSClient
      userId={session.user.id}
      initialProducts={products || []}
      categories={categories || []}
    />
  )
}
