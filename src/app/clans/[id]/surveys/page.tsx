'use client'

import { useState, useEffect, use } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeftIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'

interface Clan {
  id: string
  uuid: string
  name: string
  description?: string
}

interface Survey {
  id: string
  uuid: string
  title: string
  description?: string
  isActive: boolean
  topic: {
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
  type: string
  required: boolean
  order: number
  options: QuestionOption[]
  subQuestions?: Question[]
}

interface QuestionOption {
  id: string
  text: string
  order: number
}

export default function ClanSurveysPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const [clan, setClan] = useState<Clan | null>(null)
  const [surveys, setSurveys] = useState<Survey[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { data: session, status } = useSession()
  const router = useRouter()
  const clanId = resolvedParams.id

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/login')
      return
    }
    fetchClanSurveys()
  }, [session, status, router, clanId])

  const fetchClanSurveys = async () => {
    try {
      const response = await fetch(`/api/clans/${clanId}/surveys`)
      const data = await response.json()
      
      if (response.ok) {
        setClan(data.clan)
        setSurveys(data.surveys)
      } else {
        setError(data.error || 'Failed to fetch clan surveys')
      }
    } catch (error) {
      setError('An error occurred while fetching clan surveys')
    } finally {
      setLoading(false)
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
              <Link href="/clans" className="text-indigo-600 hover:text-indigo-900 mr-4">
                <ArrowLeftIcon className="h-5 w-5 inline mr-1" />
                Back to My Clans
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {clan ? `${clan.name} Surveys` : 'Clan Surveys'}
                </h1>
                {clan?.description && (
                  <p className="text-sm text-gray-500">{clan.description}</p>
                )}
              </div>
            </div>
            <div className="flex items-center">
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
                  <h2 className="text-lg font-medium text-purple-900">Clan Exclusive Content</h2>
                  <p className="text-sm text-purple-700">
                    These surveys are only available to members of <strong>{clan.name}</strong>. 
                    Complete them to contribute to your clan's collective insights.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Surveys List */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-6">
                Available Clan Surveys ({surveys.length})
              </h2>

              {surveys.length === 0 ? (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5V9a2 2 0 012-2h8a2 2 0 012 2v8.5c0 .55-.45 1-1 1h-4.5a1 1 0 00-.71.29l-2.5 2.5a1 1 0 01-1.42 0l-2.5-2.5A1 1 0 0012.5 18H8c-.55 0-1-.45-1-1V9z" />
                  </svg>
                  <h3 className="mt-2 text-lg font-medium text-gray-900">No clan surveys yet</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Your clan administrators haven't created any surveys yet. Check back later!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {surveys.map((survey) => (
                    <div key={survey.id} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                      <div className="mb-4">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">{survey.title}</h3>
                          <div className="flex gap-1">
                            <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                              Clan Survey
                            </span>
                            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                              survey.isActive
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {survey.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                        </div>
                        
                        <p className="text-sm text-gray-500 mb-2">
                          Topic: {survey.topic.name}
                        </p>
                        
                        {survey.description && (
                          <p className="text-sm text-gray-600 mb-3">{survey.description}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 mb-4">
                        <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                          {survey.questions.length} questions
                        </span>
                        <span className="bg-gray-100 text-gray-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                          {survey.questions.filter(q => q.required).length} required
                        </span>
                        <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                          {survey._count.responses} responses
                        </span>
                      </div>

                      <div className="flex flex-col space-y-2">
                        {survey.isActive ? (
                          <Link
                            href={`/survey/${survey.uuid}`}
                            className="w-full bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium py-2 px-3 rounded-md transition-colors text-center cursor-pointer"
                          >
                            Take Survey
                          </Link>
                        ) : (
                          <div className="w-full bg-gray-100 text-gray-500 text-sm font-medium py-2 px-3 rounded-md text-center">
                            Survey Inactive
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Help Section */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
            <h3 className="text-lg font-medium text-blue-900 mb-2">About Clan Surveys</h3>
            <p className="text-sm text-blue-800 mb-4">
              Clan surveys are exclusive to members of your clan. They allow your clan to:
            </p>
            <ul className="list-disc list-inside text-sm text-blue-800 space-y-1">
              <li>Gather feedback from clan members on specific topics</li>
              <li>Make collective decisions based on member input</li>
              <li>Build stronger community connections through shared participation</li>
              <li>Track clan-specific metrics and insights</li>
            </ul>
            <p className="text-sm text-blue-800 mt-4">
              Only authenticated clan members can access and respond to these surveys.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}