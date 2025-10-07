'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  PlusIcon, 
  PencilIcon, 
  TrashIcon,
  ChartBarIcon,
  DocumentTextIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline'

interface Topic {
  id: string
  name: string
  createdAt: string
  surveys: Survey[]
}

interface Survey {
  id: string
  uuid: string
  title: string
  description?: string
  isPublic: boolean
  isActive: boolean
  createdAt?: string
  clanId?: string
  _count: {
    responses: number
  }
}

export default function TopicsPage() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newTopicName, setNewTopicName] = useState('')
  const [creating, setCreating] = useState(false)
  const router = useRouter()

  useEffect(() => {
    fetchTopics()
  }, [])

  const fetchTopics = async () => {
    try {
      const response = await fetch('/api/admin/topics', {
        headers: { 'x-admin-auth': 'true' }
      })
      const data = await response.json()
      
      if (response.ok) {
        setTopics(data.topics)
      } else {
        setError(data.error || 'Failed to fetch topics')
      }
    } catch (error) {
      setError('An error occurred while fetching topics')
    } finally {
      setLoading(false)
    }
  }

  const createTopic = async () => {
    if (!newTopicName.trim()) return
    
    setCreating(true)
    try {
      const response = await fetch('/api/admin/topics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': 'true'
        },
        body: JSON.stringify({ name: newTopicName.trim() })
      })
      
      const data = await response.json()
      
      if (response.ok) {
        setTopics([data.topic, ...topics])
        setNewTopicName('')
        setShowCreateModal(false)
      } else {
        setError(data.error || 'Failed to create topic')
      }
    } catch (error) {
      setError('An error occurred while creating the topic')
    } finally {
      setCreating(false)
    }
  }

  const deleteTopic = async (topicId: string) => {
    if (!confirm('Are you sure you want to delete this topic? This will also delete all associated surveys and responses.')) {
      return
    }
    
    try {
      const response = await fetch(`/api/admin/topics/${topicId}`, {
        method: 'DELETE',
        headers: { 'x-admin-auth': 'true' }
      })
      
      if (response.ok) {
        setTopics(topics.filter(t => t.id !== topicId))
      } else {
        const data = await response.json()
        setError(data.error || 'Failed to delete topic')
      }
    } catch (error) {
      setError('An error occurred while deleting the topic')
    }
  }

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-sm text-red-700">{error}</div>
          <button 
            onClick={() => setError('')}
            className="mt-2 text-sm text-red-600 hover:text-red-800"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Topics & Surveys</h1>
          <p className="text-gray-600">Organize your surveys by topics and manage them</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium flex items-center cursor-pointer"
        >
          <PlusIcon className="h-4 w-4 mr-2" />
          Create Topic
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="text-2xl font-semibold text-gray-900">{topics.length}</div>
          <div className="text-sm text-gray-500">Total Topics</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="text-2xl font-semibold text-gray-900">
            {topics.reduce((sum, topic) => sum + topic.surveys.length, 0)}
          </div>
          <div className="text-sm text-gray-500">Total Surveys</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="text-2xl font-semibold text-gray-900">
            {topics.reduce((sum, topic) => sum + topic.surveys.filter(s => s.isActive).length, 0)}
          </div>
          <div className="text-sm text-gray-500">Active Surveys</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="text-2xl font-semibold text-gray-900">
            {topics.reduce((sum, topic) => 
              sum + topic.surveys.reduce((surveySum, survey) => surveySum + survey._count.responses, 0), 0
            )}
          </div>
          <div className="text-sm text-gray-500">Total Responses</div>
        </div>
      </div>

      {/* Topics List */}
      <div className="bg-white shadow rounded-lg">
        {topics.length === 0 ? (
          <div className="text-center py-12">
            <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-lg font-medium text-gray-900">No topics yet</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by creating your first topic to organize your surveys.</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium cursor-pointer"
            >
              Create Topic
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {topics.map((topic) => (
              <div key={topic.id} className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center mb-2">
                      <h3 className="text-lg font-medium text-gray-900">{topic.name}</h3>
                      <span className="ml-3 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        {topic.surveys.length} survey{topic.surveys.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mb-4">
                      Created {new Date(topic.createdAt).toLocaleDateString()}
                    </p>
                    
                    {/* Surveys */}
                    {topic.surveys.length > 0 ? (
                      <div className="space-y-2">
                        {topic.surveys.map((survey) => (
                          <div key={survey.id} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
                            <div className="flex items-center space-x-3">
                              <div className="flex items-center space-x-2">
                                {survey.isActive ? (
                                  <EyeIcon className="h-4 w-4 text-green-500" />
                                ) : (
                                  <EyeSlashIcon className="h-4 w-4 text-gray-400" />
                                )}
                                <span className="text-sm font-medium text-gray-900">
                                  {survey.title}
                                </span>
                              </div>
                              <div className="flex space-x-1">
                                {survey.clanId && (
                                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                    Clan Survey
                                  </span>
                                )}
                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                  survey.isPublic 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-yellow-100 text-yellow-800'
                                }`}>
                                  {survey.isPublic ? 'Public' : 'Private'}
                                </span>
                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                  survey.isActive 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-red-100 text-red-800'
                                }`}>
                                  {survey.isActive ? 'Active' : 'Inactive'}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm text-gray-500">
                                {survey._count.responses} responses
                              </span>
                              <Link
                                href={`/survey/${survey.uuid}`}
                                className="text-indigo-600 hover:text-indigo-800 text-sm cursor-pointer"
                              >
                                View
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-6 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-500">No surveys in this topic yet</p>
                        <Link
                          href={`/admin/topics/${topic.id}`}
                          className="mt-2 text-sm text-indigo-600 hover:text-indigo-800 cursor-pointer"
                        >
                          Add your first survey →
                        </Link>
                      </div>
                    )}
                  </div>
                  
                  {/* Actions */}
                  <div className="flex space-x-2 ml-6">
                    <Link
                      href={`/admin/topics/${topic.id}`}
                      className="p-2 text-gray-400 hover:text-indigo-500 rounded-md hover:bg-gray-100 cursor-pointer"
                      title="Manage Topic"
                    >
                      <PencilIcon className="h-4 w-4" />
                    </Link>
                    <Link
                      href={`/admin/results/${topic.id}`}
                      className="p-2 text-gray-400 hover:text-green-500 rounded-md hover:bg-gray-100 cursor-pointer"
                      title="View Results"
                    >
                      <ChartBarIcon className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => deleteTopic(topic.id)}
                      className="p-2 text-gray-400 hover:text-red-500 rounded-md hover:bg-gray-100 cursor-pointer"
                      title="Delete Topic"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Topic Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Topic</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Topic Name
              </label>
              <input
                type="text"
                placeholder="Enter topic name"
                value={newTopicName}
                onChange={(e) => setNewTopicName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
              <p className="mt-1 text-xs text-gray-500">
                Choose a descriptive name that represents the category of surveys
              </p>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowCreateModal(false)
                  setNewTopicName('')
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={createTopic}
                disabled={creating || !newTopicName.trim()}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {creating ? 'Creating...' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}