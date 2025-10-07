'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeftIcon, PlusIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import { useAdminAuth } from '@/lib/admin-auth'

interface Clan {
  id: string
  uuid: string
  name: string
  description?: string
}

function CreateTopicContent() {
  const { isAuthenticated, isLoading } = useAdminAuth()
  const [topicName, setTopicName] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [clan, setClan] = useState<Clan | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const clanId = searchParams.get('clanId')

  useEffect(() => {
    if (isAuthenticated && clanId) {
      fetchClan()
    }
  }, [isAuthenticated, clanId])

  const fetchClan = async () => {
    if (!clanId) return
    
    setLoading(true)
    try {
      const response = await fetch(`/api/admin/clans/${clanId}`, {
        headers: {
          'x-admin-auth': 'true'
        }
      })
      const data = await response.json()
      
      if (response.ok) {
        setClan(data.clan)
      } else {
        setError(data.error || 'Failed to fetch clan details')
      }
    } catch (error) {
      setError('An error occurred while fetching clan details')
    } finally {
      setLoading(false)
    }
  }

  const createTopic = async () => {
    if (!topicName.trim()) {
      setError('Topic name is required')
      return
    }
    
    setCreating(true)
    setError('')
    
    try {
      const response = await fetch('/api/admin/topics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': 'true'
        },
        body: JSON.stringify({ name: topicName.trim() })
      })
      
      const data = await response.json()
      
      if (response.ok) {
        // Navigate to the topic page with clan context if applicable
        const url = `/admin/topics/${data.topic.id}${clanId ? `?clanId=${clanId}` : ''}`
        router.push(url)
      } else {
        setError(data.error || 'Failed to create topic')
      }
    } catch (error) {
      setError('An error occurred while creating the topic')
    } finally {
      setCreating(false)
    }
  }

  const getBackUrl = () => {
    if (clanId) {
      return `/admin/clans/${clanId}/surveys`
    }
    return '/admin'
  }

  const getBackText = () => {
    if (clan) {
      return `Back to ${clan.name} Surveys`
    }
    return 'Back to Admin Dashboard'
  }

  if (!isAuthenticated || isLoading) {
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
            <div className="flex items-center">
              <Link href={getBackUrl()} className="text-indigo-600 hover:text-indigo-900 mr-4">
                <ArrowLeftIcon className="h-5 w-5 inline mr-1" />
                {getBackText()}
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Create New Topic
                  {clan && <span className="text-purple-600"> for {clan.name}</span>}
                </h1>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-3xl mx-auto py-6 sm:px-6 lg:px-8">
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

          {/* Clan Info */}
          {clan && (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 mb-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <h2 className="text-lg font-medium text-purple-900">Creating Clan Topic</h2>
                  <p className="text-sm text-purple-700">
                    This topic will be used to create surveys exclusive to <strong>{clan.name}</strong> members.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Topic Creation Form */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-6">Topic Details</h2>
              
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Topic Name *
                  </label>
                  <input
                    type="text"
                    value={topicName}
                    onChange={(e) => setTopicName(e.target.value)}
                    placeholder="Enter a descriptive topic name"
                    className="w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                    required
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Choose a clear, descriptive name that represents the subject of your surveys.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Information */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="text-lg font-medium text-blue-900 mb-2">What happens next?</h3>
            <p className="text-sm text-blue-800 mb-4">
              After creating this topic, you'll be able to:
            </p>
            <ul className="list-disc list-inside text-sm text-blue-800 space-y-1">
              <li>Add questions to build your survey</li>
              <li>Configure survey settings (public/private, active/inactive)</li>
              {clan && <li>Automatically associate surveys with {clan.name} for exclusive access</li>}
              <li>Preview and test your survey before publishing</li>
              <li>View responses and analyze results</li>
            </ul>
          </div>

          {/* Actions */}
          <div className="mt-6 flex justify-end space-x-3">
            <Link
              href={getBackUrl()}
              className="bg-gray-100 hover:bg-gray-200 text-gray-800 px-6 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer"
            >
              Cancel
            </Link>
            <button
              onClick={createTopic}
              disabled={creating || !topicName.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white px-6 py-2 rounded-md text-sm font-medium flex items-center cursor-pointer"
            >
              {creating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creating...
                </>
              ) : (
                <>
                  <PlusIcon className="h-4 w-4 mr-2" />
                  Create Topic
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function CreateTopicPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    }>
      <CreateTopicContent />
    </Suspense>
  )
}