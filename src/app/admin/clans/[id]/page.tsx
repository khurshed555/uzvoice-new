'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminAuth } from '@/lib/admin-auth'
import { PlusIcon, TrashIcon, ArrowLeftIcon, UsersIcon, FolderIcon, DocumentTextIcon, UserGroupIcon } from '@heroicons/react/24/outline'

interface Clan {
  id: string
  name: string
  description?: string
  uuid: string
  _count: {
    members: number
    surveys: number
  }
  members: ClanMember[]
}

interface ClanMember {
  id: string
  role: string
  joinedAt: string
  user: {
    id: string
    name: string
    email: string
    birthday?: string
    gender?: string
  }
}

interface Topic {
  id: string
  name: string
  surveys: Survey[]
}

interface Survey {
  id: string
  title: string
  description?: string
  isActive: boolean
  isPublic: boolean
  clanId?: string
  group?: {
    id: string
    name: string
  }
  _count: {
    responses: number
  }
}

interface ClanGroup {
  id: string
  name: string
  description?: string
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
  }
}

export default function ClanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const [clan, setClan] = useState<Clan | null>(null)
  const [topics, setTopics] = useState<Topic[]>([])
  const [groups, setGroups] = useState<ClanGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'overview' | 'topics' | 'groups' | 'members'>('overview')
  const [showCreateTopic, setShowCreateTopic] = useState(false)
  const [showCreateGroup, setShowCreateGroup] = useState(false)
  const [newTopicName, setNewTopicName] = useState('')
  const [newGroupName, setNewGroupName] = useState('')
  const [newGroupDescription, setNewGroupDescription] = useState('')
  
  const router = useRouter()
  const clanId = resolvedParams.id
  const { isAuthenticated, logout } = useAdminAuth()

  useEffect(() => {
    if (isAuthenticated) {
      fetchData()
    }
  }, [isAuthenticated, clanId])

  const fetchData = async () => {
    try {
      // Fetch clan details
      const clanResponse = await fetch(`/api/admin/clans/${clanId}`, {
        headers: { 'x-admin-auth': 'true' }
      })
      
      if (clanResponse.ok) {
        const clanData = await clanResponse.json()
        setClan(clanData.clan)
      }

      // Fetch topics
      const topicsResponse = await fetch('/api/admin/topics', {
        headers: { 'x-admin-auth': 'true' }
      })
      
      if (topicsResponse.ok) {
        const topicsData = await topicsResponse.json()
        // Show all topics, but filter surveys to only show clan-specific ones
        const topicsWithClanSurveys = topicsData.topics.map((topic: Topic) => ({
          ...topic,
          surveys: topic.surveys.filter(survey => survey.clanId === clanId)
        }))
        setTopics(topicsWithClanSurveys)
      }

      // Fetch clan groups
      const groupsResponse = await fetch(`/api/admin/clans/${clanId}/groups`, {
        headers: { 'x-admin-auth': 'true' }
      })
      
      if (groupsResponse.ok) {
        const groupsData = await groupsResponse.json()
        setGroups(groupsData.groups)
      }

    } catch (error) {
      setError('Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }

  const createTopic = async () => {
    if (!newTopicName.trim()) return

    try {
      const response = await fetch('/api/admin/topics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': 'true'
        },
        body: JSON.stringify({ name: newTopicName.trim() })
      })

      if (response.ok) {
        setNewTopicName('')
        setShowCreateTopic(false)
        fetchData()
      } else {
        const data = await response.json()
        setError(data.error || 'Failed to create topic')
      }
    } catch (error) {
      setError('Failed to create topic')
    }
  }

  const createGroup = async () => {
    if (!newGroupName.trim()) return

    try {
      const response = await fetch(`/api/admin/clans/${clanId}/groups`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': 'true'
        },
        body: JSON.stringify({ 
          name: newGroupName.trim(), 
          description: newGroupDescription.trim() || null 
        })
      })

      if (response.ok) {
        setNewGroupName('')
        setNewGroupDescription('')
        setShowCreateGroup(false)
        fetchData()
      } else {
        const data = await response.json()
        setError(data.error || 'Failed to create group')
      }
    } catch (error) {
      setError('Failed to create group')
    }
  }

  if (!isAuthenticated || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!clan) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Clan not found</h3>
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
                onClick={() => router.push('/admin/clans')}
                className="text-gray-600 hover:text-gray-900"
              >
                <ArrowLeftIcon className="h-6 w-6" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{clan.name}</h1>
                <p className="text-sm text-gray-500">{clan.description}</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="-mb-px flex space-x-8">
            {[
              { key: 'overview', label: 'Overview', icon: FolderIcon },
              { key: 'topics', label: 'Topics & Surveys', icon: DocumentTextIcon },
              { key: 'groups', label: 'Groups', icon: UserGroupIcon },
              { key: 'members', label: 'Members', icon: UsersIcon }
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key as any)}
                className={`${
                  activeTab === key
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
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

          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <UsersIcon className="h-6 w-6 text-gray-400" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Total Members</dt>
                        <dd className="text-lg font-medium text-gray-900">{clan._count.members}</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <UserGroupIcon className="h-6 w-6 text-gray-400" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Groups</dt>
                        <dd className="text-lg font-medium text-gray-900">{groups.length}</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <FolderIcon className="h-6 w-6 text-gray-400" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Active Topics</dt>
                        <dd className="text-lg font-medium text-gray-900">{topics.length}</dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <DocumentTextIcon className="h-6 w-6 text-gray-400" />
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">Total Surveys</dt>
                        <dd className="text-lg font-medium text-gray-900">
                          {topics.reduce((total, topic) => total + topic.surveys.length, 0)}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'topics' && (
            <div className="bg-white shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-lg font-medium text-gray-900">Topics & Surveys</h2>
                  <button
                    onClick={() => setShowCreateTopic(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium flex items-center"
                  >
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Create Topic
                  </button>
                </div>

                {showCreateTopic && (
                  <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                    <input
                      type="text"
                      placeholder="Topic name"
                      value={newTopicName}
                      onChange={(e) => setNewTopicName(e.target.value)}
                      className="block w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 mb-3"
                    />
                    <div className="flex space-x-2">
                      <button
                        onClick={createTopic}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm"
                      >
                        Create
                      </button>
                      <button
                        onClick={() => {
                          setShowCreateTopic(false)
                          setNewTopicName('')
                        }}
                        className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-md text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {topics.length === 0 ? (
                  <div className="text-center py-12">
                    <FolderIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No topics yet</h3>
                    <p className="mt-1 text-sm text-gray-500">Get started by creating a new topic.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {topics.map((topic) => (
                      <div key={topic.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-center mb-4">
                          <h3 className="text-lg font-medium text-gray-900">{topic.name}</h3>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => router.push(`/admin/topics/${topic.id}?clanId=${clanId}`)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded-md text-sm"
                            >
                              Create Survey
                            </button>
                            <button
                              onClick={() => router.push(`/admin/topics/${topic.id}`)}
                              className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-1 rounded-md text-sm"
                            >
                              Manage Topic
                            </button>
                          </div>
                        </div>
                        
                        {topic.surveys.length === 0 ? (
                          <div className="text-center py-6 bg-gray-50 rounded-lg">
                            <DocumentTextIcon className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                            <p className="text-sm text-gray-500 mb-3">No surveys for this clan in this topic yet.</p>
                            <button
                              onClick={() => router.push(`/admin/topics/${topic.id}?clanId=${clanId}`)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                            >
                              Create First Survey
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {topic.surveys.map((survey) => (
                              <div key={survey.id} className="border border-gray-100 rounded p-3">
                                <h4 className="font-medium text-gray-900">{survey.title}</h4>
                                <p className="text-sm text-gray-500 mt-1">{survey.description}</p>
                                <div className="flex items-center mt-2 space-x-2">
                                  <span className={`text-xs px-2 py-1 rounded-full ${
                                    survey.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                                  }`}>
                                    {survey.isActive ? 'Active' : 'Inactive'}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {survey._count.responses} responses
                                  </span>
                                  {survey.group && (
                                    <span className="bg-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded-full flex items-center">
                                      <UserGroupIcon className="h-3 w-3 mr-1" />
                                      {survey.group.name}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'groups' && (
            <div className="bg-white shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-lg font-medium text-gray-900">Clan Groups</h2>
                  <button
                    onClick={() => setShowCreateGroup(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium flex items-center"
                  >
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Create Group
                  </button>
                </div>

                {showCreateGroup && (
                  <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                    <input
                      type="text"
                      placeholder="Group name"
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      className="block w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 mb-3"
                    />
                    <textarea
                      placeholder="Group description (optional)"
                      value={newGroupDescription}
                      onChange={(e) => setNewGroupDescription(e.target.value)}
                      className="block w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 mb-3"
                      rows={3}
                    />
                    <div className="flex space-x-2">
                      <button
                        onClick={createGroup}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm"
                      >
                        Create
                      </button>
                      <button
                        onClick={() => {
                          setShowCreateGroup(false)
                          setNewGroupName('')
                          setNewGroupDescription('')
                        }}
                        className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-md text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {groups.length === 0 ? (
                  <div className="text-center py-12">
                    <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No groups yet</h3>
                    <p className="mt-1 text-sm text-gray-500">Create groups to organize clan members.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {groups.map((group) => (
                      <div key={group.id} className="border border-gray-200 rounded-lg p-4">
                        <h3 className="text-lg font-medium text-gray-900 mb-2">{group.name}</h3>
                        {group.description && (
                          <p className="text-sm text-gray-600 mb-3">{group.description}</p>
                        )}
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-500">
                            {group._count.members} members
                          </span>
                          <button
                            onClick={() => router.push(`/admin/groups/${group.id}`)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded-md text-sm"
                          >
                            Manage
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'members' && (
            <div className="bg-white shadow rounded-lg">
              <div className="px-4 py-5 sm:p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-6">Clan Members</h2>
                
                {clan.members.length === 0 ? (
                  <div className="text-center py-12">
                    <UsersIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No members yet</h3>
                    <p className="mt-1 text-sm text-gray-500">Members will appear here when they join the clan.</p>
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
                            Role
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Joined
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Details
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {clan.members.map((member) => (
                          <tr key={member.id}>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div>
                                <div className="text-sm font-medium text-gray-900">
                                  {member.user.name || 'Anonymous'}
                                </div>
                                <div className="text-sm text-gray-500">{member.user.email}</div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                member.role === 'ADMIN' ? 'bg-purple-100 text-purple-800' :
                                member.role === 'MODERATOR' ? 'bg-blue-100 text-blue-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {member.role}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {new Date(member.joinedAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {member.user.gender && (
                                <span className="mr-2">Gender: {member.user.gender}</span>
                              )}
                              {member.user.birthday && (
                                <span>Age: {Math.floor((Date.now() - new Date(member.user.birthday).getTime()) / (365.25 * 24 * 60 * 60 * 1000))}</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}