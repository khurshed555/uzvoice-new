'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface Survey {
  id: string
  uuid: string
  title: string
  description?: string
  isPublic: boolean
  isActive: boolean
  topic: {
    name: string
  }
  questions: Question[]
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

export default function SurveysPage() {
  const [surveys, setSurveys] = useState<Survey[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/login')
      return
    }
    fetchSurveys()
  }, [session, status, router])

  const fetchSurveys = async () => {
    try {
      const response = await fetch('/api/surveys')
      const data = await response.json()
      
      if (response.ok) {
        setSurveys(data.surveys)
      } else {
        setError(data.error || 'Failed to fetch surveys')
      }
    } catch (error) {
      setError('An error occurred while fetching surveys')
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
              <Link href="/dashboard" className="text-indigo-600 hover:text-indigo-900 mr-4">
                ← Back to Dashboard
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">Available Surveys</h1>
            </div>
            <div className="flex items-center">
              <span className="text-sm text-gray-700 mr-4">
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
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          {surveys.length === 0 ? (
            <div className="text-center py-12">
              <div className="bg-white shadow rounded-lg p-8">
                <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5V9a2 2 0 012-2h8a2 2 0 012 2v8.5c0 .55-.45 1-1 1h-4.5a1 1 0 00-.71.29l-2.5 2.5a1 1 0 01-1.42 0l-2.5-2.5A1 1 0 0012.5 18H8c-.55 0-1-.45-1-1V9z" />
                </svg>
                <h3 className="mt-2 text-lg font-medium text-gray-900">No surveys available</h3>
                <p className="mt-1 text-sm text-gray-500">
                  There are no active surveys at the moment. Check back later!
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {surveys.map((survey) => (
                <div key={survey.id} className="bg-white overflow-hidden shadow-lg rounded-lg hover:shadow-xl transition-shadow duration-200">
                  <div className="px-6 py-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{survey.title}</h3>
                      <div className="flex gap-1">
                        {survey.isPublic && (
                          <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                            Public
                          </span>
                        )}
                        <span className="bg-indigo-100 text-indigo-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                          Survey
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-500 mb-2">
                      Topic: {survey.topic.name}
                    </p>
                    {survey.description && (
                      <p className="text-sm text-gray-600 mb-3">
                        {survey.description}
                      </p>
                    )}
                    <p className="text-sm text-gray-600 mb-4">
                      {survey.questions.length} question{survey.questions.length !== 1 ? 's' : ''}
                    </p>
                    <div className="space-y-2 mb-4">
                      <div className="flex items-center text-xs text-gray-500">
                        <span className="font-medium">Questions:</span>
                        <span className="ml-1">
                          {survey.questions.filter(q => q.required).length} required, {survey.questions.filter(q => !q.required).length} optional
                        </span>
                      </div>
                    </div>
                    <Link
                      href={`/surveys/${survey.id}`}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md transition-colors duration-200 flex items-center justify-center cursor-pointer"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                      </svg>
                      Start Survey
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}