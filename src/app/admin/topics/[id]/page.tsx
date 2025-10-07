'use client'

import { useState, useEffect, use, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAdminAuth } from '@/lib/admin-auth'
import { PlusIcon, TrashIcon, ArrowLeftIcon } from '@heroicons/react/24/outline'

interface Topic {
  id: string
  name: string
  surveys: Survey[]
}

interface Survey {
  id: string
  uuid: string
  title: string
  description?: string
  isPublic: boolean
  isActive: boolean
  clanId?: string
  groupId?: string
  group?: {
    id: string
    name: string
  }
  questions: Question[]
  _count: {
    responses: number
  }
}
interface Question {
  id: string
  title: string
  description?: string
  type: string
  required: boolean
  order: number
  options: QuestionOption[]
  subQuestions?: Question[]
  parentId?: string
}

interface QuestionOption {
  id: string
  text: string
  order: number
}


function TopicDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const [topic, setTopic] = useState<Topic | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateSurvey, setShowCreateSurvey] = useState(false)
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null)
  
  const router = useRouter()
  const searchParams = useSearchParams()
  const topicId = resolvedParams.id
  const clanId = searchParams.get('clanId')
  const { isAuthenticated, isLoading, logout } = useAdminAuth()

  useEffect(() => {
    if (isAuthenticated) {
      fetchTopic()
    }
  }, [isAuthenticated, topicId])

  const fetchTopic = async () => {
    try {
      const response = await fetch('/api/admin/topics', {
        headers: {
          'x-admin-auth': 'true'
        }
      })
      const data = await response.json()
      
      if (response.ok) {
        const foundTopic = data.topics.find((t: Topic) => t.id === topicId)
        if (foundTopic) {
          setTopic(foundTopic)
        } else {
          setError('Topic not found')
        }
      } else {
        setError(data.error || 'Failed to fetch topic')
      }
    } catch (error) {
      setError('An error occurred while fetching the topic')
    } finally {
      setLoading(false)
    }
  }


  if (!isAuthenticated || isLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!topic) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Topic not found</h3>
          <button
            onClick={() => router.push('/admin')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md"
          >
            Back to Dashboard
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
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/admin')}
                className="text-gray-600 hover:text-gray-900 cursor-pointer"
              >
                <ArrowLeftIcon className="h-6 w-6" />
              </button>
              <h1 className="text-2xl font-bold text-gray-900">{topic.name}</h1>
            </div>
            <div className="flex items-center">
              <button
                onClick={logout}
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

          {/* Surveys Section */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-medium text-gray-900">Surveys</h2>
                <button
                  onClick={() => setShowCreateSurvey(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium flex items-center cursor-pointer"
                >
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Create Survey
                </button>
              </div>

              {topic.surveys.length === 0 ? (
                <div className="text-center py-12">
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No surveys yet</h3>
                  <p className="mt-1 text-sm text-gray-500">Get started by creating your first survey.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {topic.surveys
                    .map((survey) => (
                      <SurveyCard 
                        key={survey.id} 
                        survey={survey} 
                        onEdit={() => setSelectedSurvey(survey)}
                        onRefresh={fetchTopic}
                      />
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* Survey Management Modal */}
          {(showCreateSurvey || selectedSurvey) && (
            <SurveyModal
              survey={selectedSurvey}
              topicId={topicId}
              clanId={clanId}
              onClose={() => {
                setShowCreateSurvey(false)
                setSelectedSurvey(null)
              }}
              onSaved={() => {
                fetchTopic()
                setShowCreateSurvey(false)
                setSelectedSurvey(null)
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}

// Component to display individual survey cards
function SurveyCard({ 
  survey, 
  onEdit, 
  onRefresh 
}: { 
  survey: Survey
  onEdit: () => void
  onRefresh: () => void
}) {
  const [isDeleting, setIsDeleting] = useState(false)
  const router = useRouter()

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this survey? All questions and responses will be lost.')) {
      return
    }

    setIsDeleting(true)
    try {
      const response = await fetch(`/api/admin/surveys/${survey.id}`, {
        method: 'DELETE',
        headers: {
          'x-admin-auth': 'true'
        }
      })

      if (response.ok) {
        onRefresh()
      } else {
        alert('Failed to delete survey')
      }
    } catch (error) {
      alert('An error occurred while deleting the survey')
    } finally {
      setIsDeleting(false)
    }
  }

  const toggleActive = async () => {
    try {
      const response = await fetch(`/api/admin/surveys/${survey.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': 'true'
        },
        body: JSON.stringify({
          title: survey.title,
          description: survey.description,
          isPublic: survey.isPublic,
          isActive: !survey.isActive
        })
      })

      if (response.ok) {
        onRefresh()
      } else {
        alert('Failed to update survey status')
      }
    } catch (error) {
      alert('An error occurred while updating the survey')
    }
  }

  const copyShareLink = () => {
    const shareUrl = `${window.location.origin}/survey/${survey.uuid}`
    navigator.clipboard.writeText(shareUrl)
    alert('Share link copied to clipboard!')
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <h3 className="text-lg font-medium text-gray-900 mb-1">{survey.title}</h3>
          {survey.description && (
            <p className="text-sm text-gray-600 mb-2">{survey.description}</p>
          )}
        </div>
        <div className="flex space-x-1 ml-2">
          <button
            onClick={onEdit}
            className="p-1 text-gray-400 hover:text-indigo-600 cursor-pointer"
            title="Edit Survey"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="p-1 text-gray-400 hover:text-red-600 disabled:text-gray-300 cursor-pointer"
            title="Delete Survey"
          >
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
      
      <div className="flex flex-wrap gap-1 mb-3">
        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
          survey.isActive 
            ? 'bg-green-100 text-green-800' 
            : 'bg-gray-100 text-gray-800'
        }`}>
          {survey.isActive ? 'Active' : 'Inactive'}
        </span>
        <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
          survey.isPublic 
            ? 'bg-blue-100 text-blue-800' 
            : 'bg-orange-100 text-orange-800'
        }`}>
          {survey.isPublic ? 'Public' : 'Private'}
        </span>
        <span className="bg-gray-100 text-gray-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
          {survey.questions.length} questions
        </span>
        <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
          {survey._count.responses} responses
        </span>
        {survey.group && (
          <span className="bg-indigo-100 text-indigo-800 text-xs font-medium px-2.5 py-0.5 rounded-full flex items-center">
            <svg className="h-3 w-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {survey.group.name}
          </span>
        )}
      </div>

      <div className="flex flex-col space-y-2">
        <button
          onClick={() => router.push(`/admin/surveys/${survey.id}`)}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2 px-3 rounded-md transition-colors cursor-pointer"
        >
          Manage Questions
        </button>
        <button
          onClick={() => router.push(`/admin/surveys/${survey.id}/results`)}
          className="w-full bg-green-600 hover:bg-green-700 text-white text-sm font-medium py-2 px-3 rounded-md transition-colors cursor-pointer"
        >
          View Results
        </button>
        <div className="flex space-x-2">
          <button
            onClick={toggleActive}
            className={`flex-1 text-sm font-medium py-2 px-3 rounded-md transition-colors cursor-pointer ${
              survey.isActive
                ? 'bg-yellow-100 hover:bg-yellow-200 text-yellow-800'
                : 'bg-green-100 hover:bg-green-200 text-green-800'
            }`}
          >
            {survey.isActive ? 'Deactivate' : 'Activate'}
          </button>
          <button
            onClick={copyShareLink}
            className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-medium py-2 px-3 rounded-md transition-colors cursor-pointer"
          >
            Copy Link
          </button>
        </div>
      </div>
    </div>
  )
}

// Modal for creating/editing surveys
function SurveyModal({ 
  survey, 
  topicId, 
  clanId,
  onClose, 
  onSaved 
}: { 
  survey: Survey | null
  topicId: string
  clanId: string | null
  onClose: () => void
  onSaved: () => void
}) {
  const [title, setTitle] = useState(survey?.title || '')
  const [description, setDescription] = useState(survey?.description || '')
  const [isPublic, setIsPublic] = useState(survey?.isPublic || false)
  const [isActive, setIsActive] = useState(survey?.isActive ?? true)
  const [selectedClanId, setSelectedClanId] = useState(clanId || '')
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [clans, setClans] = useState<Array<{id: string, name: string}>>([])
  const [groups, setGroups] = useState<Array<{id: string, name: string, description?: string}>>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [clan, setClan] = useState<{id: string, name: string} | null>(null)

  useEffect(() => {
    // If we have a specific clan ID, fetch that clan's info
    const fetchClanInfo = async () => {
      if (clanId) {
        try {
          const response = await fetch(`/api/admin/clans/${clanId}`, {
            headers: {
              'x-admin-auth': 'true'
            }
          })
          if (response.ok) {
            const data = await response.json()
            setClan({ id: data.clan.id, name: data.clan.name })
          }
        } catch (error) {
          console.error('Failed to fetch clan info:', error)
        }
      }
    }
    
    // Fetch available clans if not creating for a specific clan
    const fetchClans = async () => {
      if (!clanId) {
        try {
          const response = await fetch('/api/admin/clans', {
            headers: {
              'x-admin-auth': 'true'
            }
          })
          if (response.ok) {
            const data = await response.json()
            setClans(data.clans.map((clan: any) => ({ id: clan.id, name: clan.name })))
          }
        } catch (error) {
          console.error('Failed to fetch clans:', error)
        }
      }
    }

    // Fetch groups for the selected clan
    const fetchGroups = async (targetClanId: string) => {
      try {
        const response = await fetch(`/api/admin/clans/${targetClanId}/groups`, {
          headers: {
            'x-admin-auth': 'true'
          }
        })
        if (response.ok) {
          const data = await response.json()
          setGroups(data.groups.map((group: any) => ({ 
            id: group.id, 
            name: group.name, 
            description: group.description 
          })))
        }
      } catch (error) {
        console.error('Failed to fetch groups:', error)
      }
    }
    
    fetchClanInfo()
    fetchClans()
    
    // Fetch groups if we have a clan ID
    if (clanId) {
      fetchGroups(clanId)
    }
  }, [clanId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setError('Survey title is required')
      return
    }

    setSaving(true)
    setError('')

    try {
      const url = survey ? `/api/admin/surveys/${survey.id}` : '/api/admin/surveys'
      const method = survey ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': 'true'
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          ...(survey ? {} : { topicId }), // Only include topicId for new surveys
          ...(survey ? {} : { clanId: selectedClanId || null }), // Only include clanId for new surveys
          ...(survey ? {} : { groupId: selectedGroupId || null }), // Only include groupId for new surveys
          isPublic: clanId ? false : isPublic, // Force private for clan surveys
          isActive
        })
      })

      if (response.ok) {
        onSaved()
      } else {
        const data = await response.json()
        setError(data.error || 'Failed to save survey')
      }
    } catch (error) {
      setError('An error occurred while saving the survey')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          {survey ? 'Edit Survey' : 'Create New Survey'}
          {clan && <span className="text-purple-600"> for {clan.name}</span>}
        </h3>
        
        {clan && (
          <div className="mb-4 bg-purple-50 border border-purple-200 rounded-lg p-3">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div className="ml-2">
                <p className="text-sm text-purple-800">
                  This survey will be exclusive to <strong>{clan.name}</strong> members
                </p>
              </div>
            </div>
          </div>
        )}
        
        {/* Target Audience Selection for Clan Surveys */}
        {(clanId || selectedClanId) && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Target Audience
            </label>
            <div className="space-y-3">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="audience"
                  value="all"
                  checked={!selectedGroupId}
                  onChange={() => setSelectedGroupId('')}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
                />
                <span className="ml-3 text-sm text-gray-900">
                  <strong>All clan members</strong>
                  <span className="block text-xs text-gray-500">Survey will be available to all members of the clan</span>
                </span>
              </label>
              
              {groups.length > 0 ? (
                <div className="space-y-2">
                  <span className="text-sm text-gray-600">Or select specific group:</span>
                  {groups.map((group) => (
                    <label key={group.id} className="flex items-start">
                      <input
                        type="radio"
                        name="audience"
                        value={group.id}
                        checked={selectedGroupId === group.id}
                        onChange={() => setSelectedGroupId(group.id)}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 mt-0.5"
                      />
                      <div className="ml-3 text-sm">
                        <div className="text-gray-900 font-medium">{group.name}</div>
                        {group.description && (
                          <div className="text-gray-500 text-xs">{group.description}</div>
                        )}
                        <div className="text-blue-600 text-xs">Exclusive to group members only</div>
                      </div>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500 italic">
                  No groups created yet. Survey will target all clan members.
                </div>
              )}
            </div>
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Survey Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Enter survey title"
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
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Enter survey description"
            />
          </div>
          
          <div className="mb-4 space-y-3">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                disabled={!!clanId}
                className={`h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded ${clanId ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              />
              <span className={`ml-3 text-sm ${clanId ? 'text-gray-500' : 'text-gray-900'}`}>
                Make this survey public (accessible without login)
                {clanId && <span className="text-xs text-gray-400 block">Clan surveys are always private</span>}
              </span>
            </label>
            
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded cursor-pointer"
              />
              <span className="ml-3 text-sm text-gray-900">
                Activate survey immediately
              </span>
            </label>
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
              className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-md text-sm font-medium cursor-pointer"
            >
              {saving ? 'Saving...' : (survey ? 'Update Survey' : 'Create Survey')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function TopicDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    }>
      <TopicDetailContent params={params} />
    </Suspense>
  )
}
