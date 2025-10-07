'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, UsersIcon, PlusIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline'

interface Group {
  id: string
  name: string
  description?: string
  clan: {
    id: string
    name: string
  }
  _count: {
    members: number
  }
  members: GroupMember[]
}

interface GroupMember {
  id: string
  joinedAt: string
  user: {
    id: string
    name: string
    email: string
    birthday?: string
    gender?: string
  }
}

interface ClanMember {
  id: string
  user: {
    id: string
    name: string
    email: string
    birthday?: string
    gender?: string
  }
}

export default function GroupDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const [group, setGroup] = useState<Group | null>(null)
  const [clanMembers, setClanMembers] = useState<ClanMember[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAddMember, setShowAddMember] = useState(false)
  const [showEditGroup, setShowEditGroup] = useState(false)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  
  const router = useRouter()
  const groupId = resolvedParams.id

  useEffect(() => {
    const adminToken = sessionStorage.getItem('adminToken')
    if (!adminToken || adminToken !== process.env.NEXT_PUBLIC_ADMIN_ACCESS_TOKEN) {
      router.push('/')
      return
    }
    fetchData()
  }, [router, groupId])

  const fetchData = async () => {
    try {
      // Fetch group details
      const groupResponse = await fetch(`/api/admin/groups/${groupId}`, {
        headers: { 'x-admin-auth': 'true' }
      })
      
      if (groupResponse.ok) {
        const groupData = await groupResponse.json()
        setGroup(groupData.group)
        setEditName(groupData.group.name)
        setEditDescription(groupData.group.description || '')
        
        // Fetch clan members who are not in this group
        const clanResponse = await fetch(`/api/admin/clans/${groupData.group.clan.id}`, {
          headers: { 'x-admin-auth': 'true' }
        })
        
        if (clanResponse.ok) {
          const clanData = await clanResponse.json()
          const groupMemberIds = groupData.group.members.map((m: GroupMember) => m.user.id)
          const availableMembers = clanData.clan.members.filter(
            (member: any) => !groupMemberIds.includes(member.user.id)
          )
          setClanMembers(availableMembers)
        }
      }
    } catch (error) {
      setError('Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  const updateGroup = async () => {
    if (!editName.trim()) return

    try {
      const response = await fetch(`/api/admin/groups/${groupId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': 'true'
        },
        body: JSON.stringify({
          name: editName.trim(),
          description: editDescription.trim() || null
        })
      })

      if (response.ok) {
        setShowEditGroup(false)
        fetchData()
      }
    } catch (error) {
      setError('Failed to update group')
    }
  }

  const addMember = async (userId: string) => {
    try {
      const response = await fetch(`/api/admin/groups/${groupId}/members`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': 'true'
        },
        body: JSON.stringify({ userId })
      })

      if (response.ok) {
        fetchData()
      }
    } catch (error) {
      setError('Failed to add member')
    }
  }

  const removeMember = async (userId: string) => {
    if (!confirm('Are you sure you want to remove this member from the group?')) return

    try {
      const response = await fetch(`/api/admin/groups/${groupId}/members?userId=${userId}`, {
        method: 'DELETE',
        headers: { 'x-admin-auth': 'true' }
      })

      if (response.ok) {
        fetchData()
      }
    } catch (error) {
      setError('Failed to remove member')
    }
  }

  const deleteGroup = async () => {
    if (!confirm('Are you sure you want to delete this group? This action cannot be undone.')) return

    try {
      const response = await fetch(`/api/admin/groups/${groupId}`, {
        method: 'DELETE',
        headers: { 'x-admin-auth': 'true' }
      })

      if (response.ok) {
        router.push(`/admin/clans/${group?.clan.id}`)
      }
    } catch (error) {
      setError('Failed to delete group')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!group) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Group not found</h3>
          <button
            onClick={() => router.push('/admin/clans')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md"
          >
            Back to Clans
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push(`/admin/clans/${group.clan.id}`)}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeftIcon className="h-6 w-6" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{group.name}</h1>
                <p className="text-sm text-gray-500">
                  {group.clan.name} • {group._count.members} members
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowEditGroup(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Edit Group
              </button>
              <button
                onClick={deleteGroup}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Delete Group
              </button>
              <button
                onClick={() => {
                  sessionStorage.removeItem('adminToken')
                  router.push('/')
                }}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Group Info */}
            <div className="bg-white shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Group Information</h3>
                <dl className="space-y-4">
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Name</dt>
                    <dd className="mt-1 text-sm text-gray-900">{group.name}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Description</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {group.description || 'No description provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Clan</dt>
                    <dd className="mt-1 text-sm text-gray-900">{group.clan.name}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500">Total Members</dt>
                    <dd className="mt-1 text-sm text-gray-900">{group._count.members}</dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Add Members */}
            <div className="bg-white shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Add Members</h3>
                  <button
                    onClick={() => setShowAddMember(!showAddMember)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded-md text-sm font-medium flex items-center"
                  >
                    <PlusIcon className="h-4 w-4 mr-1" />
                    Add Member
                  </button>
                </div>

                {showAddMember && (
                  <div className="mb-4">
                    {clanMembers.length === 0 ? (
                      <p className="text-sm text-gray-500">All clan members are already in this group.</p>
                    ) : (
                      <div className="max-h-40 overflow-y-auto space-y-2">
                        {clanMembers.map((member) => (
                          <div key={member.id} className="flex items-center justify-between p-2 border border-gray-200 rounded">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {member.user.name || 'Anonymous'}
                              </div>
                              <div className="text-xs text-gray-500">{member.user.email}</div>
                            </div>
                            <button
                              onClick={() => addMember(member.user.id)}
                              className="bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded text-xs"
                            >
                              Add
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Members List */}
          <div className="mt-6 bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Group Members</h3>
              
              {group.members.length === 0 ? (
                <div className="text-center py-12">
                  <UsersIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No members yet</h3>
                  <p className="mt-1 text-sm text-gray-500">Add members to this group.</p>
                </div>
              ) : (
                <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
                  <table className="min-w-full divide-y divide-gray-300">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Member
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Joined Group
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Demographics
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {group.members.map((member) => (
                        <tr key={member.id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {member.user.name || 'Anonymous'}
                              </div>
                              <div className="text-sm text-gray-500">{member.user.email}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(member.joinedAt).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <div className="space-y-1">
                              {member.user.gender && (
                                <div>Gender: {member.user.gender}</div>
                              )}
                              {member.user.birthday && (
                                <div>Age: {Math.floor((Date.now() - new Date(member.user.birthday).getTime()) / (365.25 * 24 * 60 * 60 * 1000))}</div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => removeMember(member.user.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Group Modal */}
      {showEditGroup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Edit Group</h3>
              <button
                onClick={() => setShowEditGroup(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            
            <form onSubmit={(e) => { e.preventDefault(); updateGroup(); }}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Group Name *
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                  required
                />
              </div>
              
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description (Optional)
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={3}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowEditGroup(false)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-4 py-2 rounded-md text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                >
                  Update Group
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}