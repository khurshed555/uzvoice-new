'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { PlusIcon, UserGroupIcon, ExclamationTriangleIcon, CheckCircleIcon } from '@heroicons/react/24/outline'

interface Clan {
  id: string
  uuid: string
  name: string
  description?: string
  createdAt: string
  membership: {
    id: string
    role: string
    joinedAt: string
  }
  _count: {
    members: number
    surveys: number
  }
}

export default function UserClansPage() {
  const [clans, setClans] = useState<Clan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [showJoinModal, setShowJoinModal] = useState(false)
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/login')
      return
    }
    fetchUserClans()
  }, [session, status, router])

  const fetchUserClans = async () => {
    try {
      const response = await fetch('/api/clans')
      const data = await response.json()
      
      if (response.ok) {
        setClans(data.clans)
      } else {
        setError(data.error || 'Failed to fetch clans')
      }
    } catch (error) {
      setError('An error occurred while fetching your clans')
    } finally {
      setLoading(false)
    }
  }

  const leaveClan = async (membershipId: string, clanName: string) => {
    if (!confirm(`Are you sure you want to leave ${clanName}? You will lose access to clan surveys.`)) {
      return
    }
    
    try {
      const response = await fetch(`/api/clans/leave/${membershipId}`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        const data = await response.json()
        setSuccess(data.message)
        setClans(clans.filter(c => c.membership.id !== membershipId))
      } else {
        const data = await response.json()
        setError(data.error || 'Failed to leave clan')
      }
    } catch (error) {
      setError('An error occurred while leaving the clan')
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/dashboard" className="text-indigo-600 hover:text-indigo-900 mr-4">
                ← Back to Dashboard
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">My Clans</h1>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowJoinModal(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium flex items-center cursor-pointer"
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Join Clan
              </button>
              <span className="text-sm text-gray-700">
                Welcome, {session.user?.name || session.user?.email}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4 flex items-center">
              <ExclamationTriangleIcon className="h-5 w-5 text-red-400 mr-2" />
              <div className="text-sm text-red-700">{error}</div>
              <button 
                onClick={() => setError('')}
                className="ml-auto text-red-400 hover:text-red-600"
              >
                ✕
              </button>
            </div>
          )}

          {success && (
            <div className="mb-4 rounded-md bg-green-50 p-4 flex items-center">
              <CheckCircleIcon className="h-5 w-5 text-green-400 mr-2" />
              <div className="text-sm text-green-700">{success}</div>
              <button 
                onClick={() => setSuccess('')}
                className="ml-auto text-green-400 hover:text-green-600"
              >
                ✕
              </button>
            </div>
          )}

          {/* Clans List */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-medium text-gray-900">Your Clans ({clans.length})</h2>
              </div>

              {clans.length === 0 ? (
                <div className="text-center py-12">
                  <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-lg font-medium text-gray-900">No clans joined yet</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Join a clan using a clan code to access exclusive surveys and connect with other members.
                  </p>
                  <button
                    onClick={() => setShowJoinModal(true)}
                    className="mt-4 bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium cursor-pointer"
                  >
                    Join Your First Clan
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {clans.map((clan) => (
                    <div key={clan.id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                      <div className="mb-4">
                        <div className="flex items-start justify-between">
                          <h3 className="text-lg font-semibold text-gray-900">{clan.name}</h3>
                          <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                            clan.membership.role === 'ADMIN' 
                              ? 'bg-red-100 text-red-800'
                              : clan.membership.role === 'MODERATOR'
                              ? 'bg-yellow-100 text-yellow-800'  
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {clan.membership.role}
                          </span>
                        </div>
                        {clan.description && (
                          <p className="text-sm text-gray-600 mt-2">{clan.description}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 mb-4">
                        <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                          {clan._count.members} members
                        </span>
                        <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                          {clan._count.surveys} surveys
                        </span>
                      </div>

                      <div className="text-xs text-gray-500 mb-4">
                        Joined: {new Date(clan.membership.joinedAt).toLocaleDateString()}
                      </div>

                      <div className="flex flex-col space-y-2">
                        <Link
                          href={`/clans/${clan.id}/surveys`}
                          className="w-full bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium py-2 px-3 rounded-md transition-colors text-center cursor-pointer"
                        >
                          View Clan Surveys
                        </Link>
                        <button
                          onClick={() => leaveClan(clan.membership.id, clan.name)}
                          className="w-full bg-red-100 hover:bg-red-200 text-red-800 text-sm font-medium py-2 px-3 rounded-md transition-colors cursor-pointer"
                        >
                          Leave Clan
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* How to Join Section */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="text-lg font-medium text-blue-900 mb-2">How to Join Clans</h3>
            <p className="text-sm text-blue-800 mb-4">
              To join a clan, you need a clan join code (UUID) from a clan administrator. Once you have the code:
            </p>
            <ol className="list-decimal list-inside text-sm text-blue-800 space-y-1">
              <li>Click the "Join Clan" button above</li>
              <li>Enter the clan join code</li>
              <li>Click "Join" to become a member</li>
              <li>Access exclusive clan surveys and connect with other members</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Join Clan Modal */}
      {showJoinModal && (
        <JoinClanModal
          onClose={() => setShowJoinModal(false)}
          onJoined={(newClan) => {
            setClans([...clans, newClan])
            setShowJoinModal(false)
            setSuccess(`Successfully joined ${newClan.name}!`)
          }}
          onError={(error) => {
            setError(error)
            setShowJoinModal(false)
          }}
        />
      )}
    </div>
  )
}

// Join clan modal component
function JoinClanModal({ 
  onClose, 
  onJoined,
  onError
}: { 
  onClose: () => void
  onJoined: (clan: Clan) => void
  onError: (error: string) => void
}) {
  const [clanUuid, setClanUuid] = useState('')
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!clanUuid.trim()) {
      setError('Clan join code is required')
      return
    }

    setJoining(true)
    setError('')

    try {
      const response = await fetch('/api/clans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          clanUuid: clanUuid.trim()
        })
      })

      if (response.ok) {
        const data = await response.json()
        onJoined(data.clan)
      } else {
        const data = await response.json()
        const errorMessage = data.error || 'Failed to join clan'
        setError(errorMessage)
        
        // Close modal and show error in parent after a brief delay
        setTimeout(() => {
          onError(errorMessage)
        }, 100)
      }
    } catch (error) {
      const errorMessage = 'An error occurred while joining the clan'
      setError(errorMessage)
      setTimeout(() => {
        onError(errorMessage)
      }, 100)
    } finally {
      setJoining(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Join a Clan</h3>
        
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Clan Join Code *
            </label>
            <input
              type="text"
              value={clanUuid}
              onChange={(e) => setClanUuid(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-purple-500 focus:border-purple-500"
              placeholder="Enter clan join code (UUID)"
              required
            />
            <p className="mt-1 text-xs text-gray-500">
              Get this code from a clan administrator
            </p>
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
              disabled={joining}
              className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md text-sm font-medium cursor-pointer"
            >
              {joining ? 'Joining...' : 'Join Clan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}