'use client'

import { useState, useEffect, use } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeftIcon, PlusIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import { useAdminAuth } from '@/lib/admin-auth'

interface Clan {
  id: string
  uuid: string
  name: string
  description?: string
  _count: {
    members: number
  }
}

interface Survey {
  id: string
  uuid: string
  title: string
  description?: string
  isActive: boolean
  isPublic: boolean
  createdAt: string
  topic: {
    name: string
  }
  _count: {
    questions: number
    responses: number
  }
}

export default function AdminClanSurveysPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const { isAuthenticated, isLoading } = useAdminAuth()
  const [clan, setClan] = useState<Clan | null>(null)
  const [surveys, setSurveys] = useState<Survey[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { data: session, status } = useSession()
  const router = useRouter()
  const clanId = resolvedParams.id

  useEffect(() => {
    if (isAuthenticated && status !== 'loading' && session) {
      fetchClanData()
    }
  }, [isAuthenticated, session, status, clanId])

  const fetchClanData = async () => {
    try {
      // Fetch clan details
      const clanResponse = await fetch(`/api/admin/clans/${clanId}`, {
        headers: {
          'x-admin-auth': 'true'
        }
      })
      const clanData = await clanResponse.json()
      
      if (clanResponse.ok) {
        setClan(clanData.clan)
      } else {
        setError(clanData.error || 'Failed to fetch clan details')
        return
      }

      // Fetch clan surveys
      const surveysResponse = await fetch(`/api/clans/${clanId}/surveys`)
      const surveysData = await surveysResponse.json()
      
      if (surveysResponse.ok) {
        setSurveys(surveysData.surveys)
      } else {
        setError(surveysData.error || 'Failed to fetch clan surveys')
      }
    } catch (error) {
      setError('An error occurred while fetching clan data')
    } finally {
      setLoading(false)
    }
  }

  const toggleSurveyStatus = async (surveyId: string, currentStatus: boolean) => {
    try {
      const response = await fetch(`/api/admin/surveys/${surveyId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': 'true'
        },
        body: JSON.stringify({
          isActive: !currentStatus
        })
      })

      if (response.ok) {
        setSurveys(surveys.map(s => 
          s.id === surveyId 
            ? { ...s, isActive: !currentStatus }
            : s
        ))
      } else {
        const data = await response.json()
        setError(data.error || 'Failed to update survey status')
      }
    } catch (error) {
      setError('An error occurred while updating the survey')
    }
  }

  if (!isAuthenticated || isLoading || status === 'loading' || loading) {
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
              <Link href="/admin/clans" className="text-indigo-600 hover:text-indigo-900 mr-4">
                <ArrowLeftIcon className="h-5 w-5 inline mr-1" />
                Back to Clans
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {clan ? `${clan.name} - Surveys` : 'Clan Surveys'}
                </h1>
                {clan?.description && (
                  <p className="text-sm text-gray-500">{clan.description}</p>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push(`/admin/topics/new?clanId=${clanId}`)}
                className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md text-sm font-medium flex items-center cursor-pointer"
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Create Clan Survey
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

          {/* Clan Info */}
          {clan && (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-6 mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-medium text-purple-900">{clan.name}</h2>
                  {clan.description && (
                    <p className="text-sm text-purple-700 mt-1">{clan.description}</p>
                  )}
                  <div className="mt-2">
                    <span className="text-sm text-purple-600">
                      {clan._count.members} members
                    </span>
                    <span className="mx-2 text-purple-300">•</span>
                    <span className="text-sm text-purple-600">
                      Clan ID: {clan.uuid}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Surveys List */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-medium text-gray-900">
                  Clan Surveys ({surveys.length})
                </h2>
              </div>

              {surveys.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5V9a2 2 0 012-2h8a2 2 0 012 2v8.5c0 .55-.45 1-1 1h-4.5a1 1 0 00-.71.29l-2.5 2.5a1 1 0 01-1.42 0l-2.5-2.5A1 1 0 0012.5 18H8c-.55 0-1-.45-1-1V9z" />
                  </svg>
                  <h3 className="mt-2 text-lg font-medium text-gray-900">No clan surveys yet</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Create surveys specifically for this clan&apos;s members.
                  </p>
                  <button
                    onClick={() => router.push(`/admin/topics/new?clanId=${clanId}`)}
                    className="mt-4 inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 cursor-pointer"
                  >
                    <PlusIcon className="h-4 w-4 mr-2" />
                    Create First Clan Survey
                  </button>
                </div>
              ) : (
                <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
                  <table className="min-w-full divide-y divide-gray-300">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Survey
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Topic
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Stats
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {surveys.map((survey) => (
                        <tr key={survey.id}>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div>
                              <div className="text-sm font-medium text-gray-900">{survey.title}</div>
                              {survey.description && (
                                <div className="text-sm text-gray-500">{survey.description}</div>
                              )}
                              <div className="flex gap-1 mt-1">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                  Clan Survey
                                </span>
                                {!survey.isPublic && (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                    Private
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {survey.topic.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              survey.isActive
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {survey.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            <div>
                              <div>{survey._count.questions} questions</div>
                              <div>{survey._count.responses} responses</div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                            <Link
                              href={`/survey/${survey.uuid}`}
                              className="text-indigo-600 hover:text-indigo-900 cursor-pointer"
                            >
                              View
                            </Link>
                            <Link
                              href={`/admin/surveys/${survey.id}/results`}
                              className="text-blue-600 hover:text-blue-900 cursor-pointer"
                            >
                              Results
                            </Link>
                            <button
                              onClick={() => toggleSurveyStatus(survey.id, survey.isActive)}
                              className={`${
                                survey.isActive
                                  ? 'text-red-600 hover:text-red-900'
                                  : 'text-green-600 hover:text-green-900'
                              } cursor-pointer`}
                            >
                              {survey.isActive ? 'Deactivate' : 'Activate'}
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

          {/* Information */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="text-lg font-medium text-blue-900 mb-2">Clan Survey Management</h3>
            <p className="text-sm text-blue-800 mb-4">
              Clan surveys are exclusive to authenticated members of this clan. Key features:
            </p>
            <ul className="list-disc list-inside text-sm text-blue-800 space-y-1">
              <li>Only clan members can access and respond to these surveys</li>
              <li>All clan surveys are automatically set as private (authentication required)</li>
              <li>Use clan surveys for internal feedback, decisions, and member engagement</li>
              <li>Track clan-specific metrics and insights separate from public surveys</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}