'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminAuth } from '@/lib/admin-auth'
import { PlusIcon, TrashIcon, ArrowLeftIcon, UsersIcon, ChartBarIcon } from '@heroicons/react/24/outline'

interface Clan {
  id: string
  uuid: string
  name: string
  description?: string
  createdAt: string
  members: ClanMembership[]
  surveys: Survey[]
  _count: {
    members: number
    surveys: number
  }
}

interface ClanMembership {
  id: string
  role: string
  joinedAt: string
  user: {
    id: string
    name: string | null
    email: string
  }
}

interface Survey {
  id: string
  title: string
  isActive: boolean
}

export default function AdminClansPage() {
  const [clans, setClans] = useState<Clan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedClan, setSelectedClan] = useState<Clan | null>(null)
  const router = useRouter()
  const { isAuthenticated, logout } = useAdminAuth()

  useEffect(() => {
    if (isAuthenticated) {
      fetchClans()
    }
  }, [isAuthenticated])

  const fetchClans = async () => {
    try {
      const response = await fetch('/api/admin/clans', {
        headers: {
          'x-admin-auth': 'true'
        }
      })
      const data = await response.json()
      
      if (response.ok) {
        setClans(data.clans)
      } else {
        setError(data.error || 'Failed to fetch clans')
      }
    } catch (error) {
      setError('An error occurred while fetching clans')
    } finally {
      setLoading(false)
    }
  }

  const deleteClan = async (clanId: string) => {
    if (!confirm('Are you sure you want to delete this clan? This will remove all members and associated surveys.')) {
      return
    }
    
    try {
      const response = await fetch(`/api/admin/clans/${clanId}`, {
        method: 'DELETE',
        headers: {
          'x-admin-auth': 'true'
        }
      })
      
      if (response.ok) {
        setClans(clans.filter(c => c.id !== clanId))
      } else {
        const data = await response.json()
        setError(data.error || 'Failed to delete clan')
      }
    } catch (error) {
      setError('An error occurred while deleting the clan')
    }
  }

  const copyJoinLink = (clanUuid: string) => {
    const joinCode = clanUuid
    navigator.clipboard.writeText(joinCode)
    alert('Clan join code copied to clipboard!')
  }

  const handleLogout = () => {
    logout()
  }

  if (!isAuthenticated || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/admin')}
                className="text-gray-600 hover:text-gray-900 cursor-pointer"
              >
                <ArrowLeftIcon className="h-6 w-6" />
              </button>
              <h1 className="text-2xl font-bold text-gray-900">Clan Management</h1>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium flex items-center cursor-pointer"
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Create Clan
              </button>
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          {/* Stats */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <UsersIcon className="h-6 w-6 text-purple-400" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Total Clans</dt>
                      <dd className="text-lg font-medium text-gray-900">{clans.length}</dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <UsersIcon className="h-6 w-6 text-blue-400" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Total Members</dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {clans.reduce((sum, clan) => sum + clan._count.members, 0)}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <ChartBarIcon className="h-6 w-6 text-green-400" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">Clan Surveys</dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {clans.reduce((sum, clan) => sum + clan._count.surveys, 0)}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Clans List */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Clans</h2>
              {clans.length === 0 ? (
                <div className="text-center py-12">
                  <UsersIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No clans yet</h3>
                  <p className="mt-1 text-sm text-gray-500">Get started by creating your first clan.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {clans.map((clan) => (
                    <div key={clan.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex justify-between items-start mb-3">
                        <div className="flex-1">
                          <h3 className="text-lg font-medium text-gray-900 mb-1">{clan.name}</h3>
                          {clan.description && (
                            <p className="text-sm text-gray-600 mb-2">{clan.description}</p>
                          )}
                        </div>
                        <button
                          onClick={() => deleteClan(clan.id)}
                          className="p-1 text-gray-400 hover:text-red-600 cursor-pointer"
                          title="Delete Clan"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                      
                      <div className="flex flex-wrap gap-1 mb-3">
                        <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                          {clan._count.members} members
                        </span>
                        <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                          {clan._count.surveys} surveys
                        </span>
                      </div>

                      <div className="flex flex-col space-y-2">
                        <button
                          onClick={() => router.push(`/admin/clans/${clan.id}`)}
                          className="w-full bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium py-2 px-3 rounded-md transition-colors cursor-pointer"
                        >
                          Manage Clan
                        </button>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => copyJoinLink(clan.uuid)}
                            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-medium py-2 px-3 rounded-md transition-colors cursor-pointer"
                          >
                            Copy Join Code
                          </button>
                          <button
                            onClick={() => router.push(`/admin/clans/${clan.id}/surveys`)}
                            className="flex-1 bg-blue-100 hover:bg-blue-200 text-blue-800 text-sm font-medium py-2 px-3 rounded-md transition-colors cursor-pointer"
                          >
                            Surveys
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Create Clan Modal */}
      {showCreateModal && (
        <ClanModal
          onClose={() => setShowCreateModal(false)}
          onSaved={(newClan) => {
            setClans([newClan, ...clans])
            setShowCreateModal(false)
          }}
        />
      )}
    </div>
  )
}

// Clan creation modal component
function ClanModal({ 
  onClose, 
  onSaved 
}: { 
  onClose: () => void
  onSaved: (clan: Clan) => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Clan name is required')
      return
    }

    setSaving(true)
    setError('')

    try {
      const response = await fetch('/api/admin/clans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': 'true'
        },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim() || null
        })
      })

      if (response.ok) {
        const data = await response.json()
        onSaved(data.clan)
      } else {
        const data = await response.json()
        setError(data.error || 'Failed to create clan')
      }
    } catch (error) {
      setError('An error occurred while creating the clan')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Clan</h3>
        
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Clan Name *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
              placeholder="Enter clan name"
              required
            />
          </div>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (Optional)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
              placeholder="Enter clan description"
            />
          </div>
          
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2 rounded-md text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md text-sm font-medium cursor-pointer"
            >
              {saving ? 'Creating...' : 'Create Clan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}