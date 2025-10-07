'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  PlusIcon, 
  DocumentTextIcon, 
  UserGroupIcon, 
  ChartBarIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon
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

interface Clan {
  id: string
  uuid: string
  name: string
  description?: string
  _count: {
    members: number
    surveys: number
  }
}

export default function AdminDashboard() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [clans, setClans] = useState<Clan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const router = useRouter()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      // Fetch topics and surveys
      const topicsResponse = await fetch('/api/admin/topics', {
        headers: { 'x-admin-auth': 'true' }
      })
      const topicsData = await topicsResponse.json()
      
      // Fetch clans
      const clansResponse = await fetch('/api/admin/clans', {
        headers: { 'x-admin-auth': 'true' }
      })
      const clansData = await clansResponse.json()
      
      if (topicsResponse.ok) {
        setTopics(topicsData.topics)
      }
      
      if (clansResponse.ok) {
        setClans(clansData.clans)
      }
      
      if (!topicsResponse.ok && !clansResponse.ok) {
        setError('Failed to fetch data')
      }
    } catch (error) {
      setError('An error occurred while fetching data')
    } finally {
      setLoading(false)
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const totalSurveys = topics.reduce((sum, topic) => sum + topic.surveys.length, 0)
  const activeSurveys = topics.reduce((sum, topic) => 
    sum + topic.surveys.filter(s => s.isActive).length, 0
  )
  const totalResponses = topics.reduce((sum, topic) => 
    sum + topic.surveys.reduce((surveySum, survey) => surveySum + survey._count.responses, 0), 0
  )
  const totalClanMembers = clans.reduce((sum, clan) => sum + clan._count.members, 0)
  const totalClanSurveys = clans.reduce((sum, clan) => sum + clan._count.surveys, 0)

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
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600">Manage your surveys, clans, and view analytics</p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <DocumentTextIcon className="h-8 w-8 text-blue-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Surveys</p>
              <p className="text-2xl font-semibold text-gray-900">{totalSurveys}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <EyeIcon className="h-8 w-8 text-green-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Active Surveys</p>
              <p className="text-2xl font-semibold text-gray-900">{activeSurveys}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <UserGroupIcon className="h-8 w-8 text-purple-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Clan Members</p>
              <p className="text-2xl font-semibold text-gray-900">{totalClanMembers}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <ChartBarIcon className="h-8 w-8 text-orange-500" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">Total Responses</p>
              <p className="text-2xl font-semibold text-gray-900">{totalResponses}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/admin/topics/new"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <PlusIcon className="h-6 w-6 text-indigo-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">Create New Topic</p>
              <p className="text-sm text-gray-500">Start building surveys</p>
            </div>
          </Link>
          
          <Link
            href="/admin/clans"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <UserGroupIcon className="h-6 w-6 text-purple-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">Manage Clans</p>
              <p className="text-sm text-gray-500">Create & organize clans</p>
            </div>
          </Link>
          
          <Link
            href="/admin/results"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <ChartBarIcon className="h-6 w-6 text-green-500" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">View Results</p>
              <p className="text-sm text-gray-500">Analyze survey data</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Topics & Surveys */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Topics & Surveys</h2>
          <Link
            href="/admin/topics"
            className="text-sm text-indigo-600 hover:text-indigo-800 cursor-pointer"
          >
            View all →
          </Link>
        </div>
        
        {topics.length === 0 ? (
          <div className="text-center py-8">
            <DocumentTextIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No topics yet</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by creating your first topic.</p>
            <Link
              href="/admin/topics/new"
              className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Create Topic
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {topics.slice(0, 5).map((topic) => (
              <div key={topic.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-sm font-medium text-gray-900">{topic.name}</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      {topic.surveys.length} survey{topic.surveys.length !== 1 ? 's' : ''} • 
                      Created {new Date(topic.createdAt).toLocaleDateString()}
                    </p>
                    
                    {topic.surveys.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {topic.surveys.slice(0, 3).map((survey) => (
                          <span
                            key={survey.id}
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              survey.isActive
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {survey.title}
                            {survey.clanId && <span className="ml-1 text-purple-600">🏰</span>}
                          </span>
                        ))}
                        {topic.surveys.length > 3 && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            +{topic.surveys.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex space-x-2 ml-4">
                    <Link
                      href={`/admin/topics/${topic.id}`}
                      className="p-2 text-gray-400 hover:text-indigo-500 cursor-pointer"
                      title="Edit Topic"
                    >
                      <PencilIcon className="h-4 w-4" />
                    </Link>
                    <Link
                      href={`/admin/results/${topic.id}`}
                      className="p-2 text-gray-400 hover:text-green-500 cursor-pointer"
                      title="View Results"
                    >
                      <ChartBarIcon className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => deleteTopic(topic.id)}
                      className="p-2 text-gray-400 hover:text-red-500 cursor-pointer"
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

      {/* Clans Overview */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Clans Overview</h2>
          <Link
            href="/admin/clans"
            className="text-sm text-indigo-600 hover:text-indigo-800 cursor-pointer"
          >
            Manage clans →
          </Link>
        </div>
        
        {clans.length === 0 ? (
          <div className="text-center py-8">
            <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No clans yet</h3>
            <p className="mt-1 text-sm text-gray-500">Create clans to organize exclusive surveys.</p>
            <Link
              href="/admin/clans"
              className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 cursor-pointer"
            >
              <PlusIcon className="h-4 w-4 mr-2" />
              Create Clan
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {clans.slice(0, 6).map((clan) => (
              <div key={clan.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-sm font-medium text-gray-900">{clan.name}</h3>
                  <Link
                    href={`/admin/clans/${clan.id}/surveys`}
                    className="text-purple-600 hover:text-purple-800 cursor-pointer"
                  >
                    <EyeIcon className="h-4 w-4" />
                  </Link>
                </div>
                {clan.description && (
                  <p className="text-xs text-gray-500 mb-2">{clan.description}</p>
                )}
                <div className="flex justify-between text-xs text-gray-500">
                  <span>{clan._count.members} members</span>
                  <span>{clan._count.surveys} surveys</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}