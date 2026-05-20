import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { SalesClient } from '@/components/sales/sales-client'

export default async function SalesPage() {
  const supabase = await createClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', session.user.id).single()
  if (!profile) redirect('/login')

  const isAdmin = ['admin', 'supervisor'].includes(profile.role)

  const query = supabase
    .from('sales')
    .select('*, items:sale_items(*)')
    .eq('status', 'completed')
    .order('created_at', { ascending: false })
    .limit(200)

  if (!isAdmin) query.eq('user_id', session.user.id)

  const { data: sales } = await query

  return <SalesClient sales={sales || []} isAdmin={isAdmin} />
}
