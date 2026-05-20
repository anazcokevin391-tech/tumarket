'use client'
import { useState } from 'react'
import { Profile, Role } from '@/lib/types'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Modal } from '@/components/ui/modal'
import { formatDate } from '@/lib/utils'
import { UserPlus, Edit2, Shield, Users } from 'lucide-react'
import toast from 'react-hot-toast'

interface SettingsClientProps {
  users: Profile[]
  currentUserId: string
}

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Administrador' },
  { value: 'supervisor', label: 'Supervisor' },
  { value: 'cajero', label: 'Cajero' },
]

const ROLE_VARIANT: Record<Role, 'danger' | 'warning' | 'neutral'> = {
  admin: 'danger',
  supervisor: 'warning',
  cajero: 'neutral',
}

export function SettingsClient({ users: initial, currentUserId }: SettingsClientProps) {
  const [users, setUsers] = useState(initial)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [editUser, setEditUser] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(false)

  const [inviteForm, setInviteForm] = useState({ email: '', full_name: '', role: 'cajero', password: '' })
  const [editForm, setEditForm] = useState({ full_name: '', role: 'cajero' as Role, active: true })

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { data, error } = await supabase.auth.admin ?
      // Use signUp for self-service registration (admin creates via API route in production)
      { data: null, error: new Error('Use API route') } :
      { data: null, error: new Error('Use API route') }

    // For now, guide admin to use Supabase dashboard for user creation
    toast.error('Para crear usuarios, usa el panel de Supabase → Authentication → Users → Add user, luego asigna el rol aquí.')
    setLoading(false)
  }

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editUser) return
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: editForm.full_name, role: editForm.role, active: editForm.active })
      .eq('id', editUser.id)
    if (error) { toast.error('Error al actualizar'); setLoading(false); return }
    setUsers((prev) => prev.map((u) => u.id === editUser.id
      ? { ...u, full_name: editForm.full_name, role: editForm.role, active: editForm.active }
      : u
    ))
    toast.success('Usuario actualizado')
    setEditUser(null)
    setLoading(false)
  }

  const openEdit = (user: Profile) => {
    setEditForm({ full_name: user.full_name, role: user.role, active: user.active })
    setEditUser(user)
  }

  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Configuración</h1>
          <p className="text-gray-500 text-sm">Gestión de usuarios y roles</p>
        </div>
        <Button onClick={() => setInviteOpen(true)} size="sm">
          <UserPlus className="h-4 w-4" />
          Agregar usuario
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Administradores', count: users.filter((u) => u.role === 'admin').length, icon: Shield, color: 'text-red-600 bg-red-50' },
          { label: 'Supervisores', count: users.filter((u) => u.role === 'supervisor').length, icon: Shield, color: 'text-amber-600 bg-amber-50' },
          { label: 'Cajeros', count: users.filter((u) => u.role === 'cajero').length, icon: Users, color: 'text-gray-600 bg-gray-50' },
        ].map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
              <div className={`inline-flex p-2 rounded-lg mb-2 ${s.color}`}><Icon className="h-4 w-4" /></div>
              <p className="text-2xl font-bold text-gray-900">{s.count}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          )
        })}
      </div>

      {/* Users table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-500">Usuario</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Rol</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Estado</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500">Creado</th>
                <th className="text-center px-4 py-3 font-medium text-gray-500">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{u.full_name}</p>
                    <p className="text-xs text-gray-400">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={ROLE_VARIANT[u.role]} className="capitalize">{u.role}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={u.active ? 'success' : 'neutral'}>{u.active ? 'Activo' : 'Inactivo'}</Badge>
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(u.created_at)}</td>
                  <td className="px-4 py-3 text-center">
                    {u.id !== currentUserId && (
                      <button onClick={() => openEdit(u)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors">
                        <Edit2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invite info modal */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Agregar usuario" size="md">
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-100 rounded-lg p-4 text-sm text-amber-700">
            <p className="font-medium mb-1">Pasos para agregar un usuario:</p>
            <ol className="list-decimal list-inside space-y-1 text-amber-600">
              <li>Ve a tu proyecto en <strong>supabase.com</strong></li>
              <li>Navega a <strong>Authentication → Users</strong></li>
              <li>Clic en <strong>Add user → Create new user</strong></li>
              <li>Ingresa el correo y contraseña del usuario</li>
              <li>Vuelve aquí y edita el usuario para asignar su rol</li>
            </ol>
          </div>
          <Button onClick={() => setInviteOpen(false)} variant="outline" className="w-full">Entendido</Button>
        </div>
      </Modal>

      {/* Edit user modal */}
      <Modal open={!!editUser} onClose={() => setEditUser(null)} title="Editar usuario" size="sm">
        {editUser && (
          <form onSubmit={handleEdit} className="space-y-4">
            <Input
              id="full_name"
              label="Nombre completo"
              value={editForm.full_name}
              onChange={(e) => setEditForm((p) => ({ ...p, full_name: e.target.value }))}
              required
            />
            <Select
              id="role"
              label="Rol"
              value={editForm.role}
              onChange={(e) => setEditForm((p) => ({ ...p, role: e.target.value as Role }))}
              options={ROLE_OPTIONS}
            />
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="active"
                checked={editForm.active}
                onChange={(e) => setEditForm((p) => ({ ...p, active: e.target.checked }))}
                className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
              />
              <label htmlFor="active" className="text-sm text-gray-700">Usuario activo</label>
            </div>
            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => setEditUser(null)} className="flex-1">Cancelar</Button>
              <Button type="submit" loading={loading} className="flex-1">Guardar</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
