'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeftIcon, ChartBarIcon, UserIcon } from '@heroicons/react/24/outline'
import { useAdminAuth } from '@/lib/admin-auth'

interface Survey {
  id: string
  uuid: string
  title: string
  description?: string
  isPublic: boolean
  isActive: boolean
  topic: {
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

interface QuestionResult {
  questionId: string
  question: Question
  totalResponses: number
  textResponses: Array<{
    id: string
    textValue: string | null
    createdAt: string
    user: {
      name: string | null
      email: string
    }
  }>
  optionResults: Array<{
    optionId: string
    option: QuestionOption
    count: number
    percentage: number
  }>
}

export default function SurveyResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const { isAuthenticated, isLoading, logout } = useAdminAuth()
  const [survey, setSurvey] = useState<Survey | null>(null)
  const [results, setResults] = useState<QuestionResult[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  
  const router = useRouter()
  const surveyId = resolvedParams.id

  useEffect(() => {
    if (isAuthenticated) {
      fetchSurveyResults()
    }
  }, [isAuthenticated, surveyId])

  const fetchSurveyResults = async () => {
    try {
      const response = await fetch(`/api/admin/surveys/${surveyId}/results`, {
        headers: {
          'x-admin-auth': 'true'
        }
      })
      const data = await response.json()
      
      if (response.ok) {
        setSurvey(data.survey)
        setResults(data.results)
      } else {
        setError(data.error || 'Failed to fetch survey results')
      }
    } catch (error) {
      setError('An error occurred while fetching the survey results')
    } finally {
      setLoading(false)
    }
  }

  const QUESTION_TYPES = [
    { value: 'TEXT', label: 'Text Input' },
    { value: 'TEXTAREA', label: 'Long Text' },
    { value: 'NUMBER', label: 'Number' },
    { value: 'EMAIL', label: 'Email' },
    { value: 'DATE', label: 'Date' },
    { value: 'SINGLE_CHOICE', label: 'Single Choice' },
    { value: 'MULTIPLE_CHOICE', label: 'Multiple Choice' }
  ]

  if (!isAuthenticated || isLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!survey) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Survey not found</h3>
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
                onClick={() => router.push(`/admin/topics/${survey.topic.id}`)}
                className="text-gray-600 hover:text-gray-900 cursor-pointer"
              >
                <ArrowLeftIcon className="h-6 w-6" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Survey Results</h1>
                <p className="text-sm text-gray-500">{survey.title} - {survey.topic.name}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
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
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          {/* Survey Overview */}
          <div className="bg-white shadow rounded-lg mb-6">
            <div className="px-4 py-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium text-gray-900">Survey Overview</h2>
                <div className="flex items-center space-x-4">
                  <div className="flex items-center text-sm text-gray-500">
                    <UserIcon className="h-4 w-4 mr-1" />
                    <span>{survey._count.responses} Total Responses</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <ChartBarIcon className="h-4 w-4 mr-1" />
                    <span>{survey.questions.length} Questions</span>
                  </div>
                </div>
              </div>
              {survey.description && (
                <p className="text-sm text-gray-600 mb-4">{survey.description}</p>
              )}
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <span>Survey ID: {survey.id.slice(0, 8)}...</span>
                {survey.isPublic && (
                  <button
                    onClick={() => {
                      const shareUrl = `${window.location.origin}/survey/${survey.uuid}`
                      navigator.clipboard.writeText(shareUrl)
                      alert('Share link copied to clipboard!')
                    }}
                    className="text-indigo-600 hover:text-indigo-800 cursor-pointer"
                  >
                    Copy Share Link
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="space-y-6">
            {results.length === 0 ? (
              <div className="bg-white shadow rounded-lg">
                <div className="px-4 py-12 text-center">
                  <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No responses yet</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Responses will appear here once users start filling out the survey.
                  </p>
                </div>
              </div>
            ) : (
              results.map((result, index) => (
                <div key={result.questionId} className="bg-white shadow rounded-lg">
                  <div className="px-4 py-5 sm:p-6">
                    <div className="mb-4">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="bg-gray-100 text-gray-800 text-xs font-medium px-2.5 py-0.5 rounded">
                          #{index + 1}
                        </span>
                        <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
                          {QUESTION_TYPES.find(t => t.value === result.question.type)?.label}
                        </span>
                        {result.question.required && (
                          <span className="bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded">
                            Required
                          </span>
                        )}
                        <span className="bg-green-100 text-green-800 text-xs font-medium px-2.5 py-0.5 rounded">
                          {result.totalResponses} responses
                        </span>
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">{result.question.title}</h3>
                      {result.question.description && (
                        <p className="text-sm text-gray-600 mb-3">{result.question.description}</p>
                      )}
                    </div>

                    {/* Choice Questions Results */}
                    {['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(result.question.type) && (
                      <div className="space-y-3">
                        <h4 className="text-sm font-medium text-gray-700">Response Distribution:</h4>
                        {result.optionResults.map((optionResult) => (
                          <div key={optionResult.optionId} className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="text-sm text-gray-900">{optionResult.option.text}</span>
                              <span className="text-sm text-gray-500">
                                {optionResult.count} ({optionResult.percentage.toFixed(1)}%)
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-indigo-600 h-2 rounded-full transition-all duration-500 ease-out"
                                style={{ width: `${optionResult.percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Text Questions Results */}
                    {['TEXT', 'TEXTAREA', 'NUMBER', 'EMAIL', 'DATE'].includes(result.question.type) && (
                      <div className="space-y-3">
                        <h4 className="text-sm font-medium text-gray-700">Text Responses:</h4>
                        {result.textResponses.length === 0 ? (
                          <p className="text-sm text-gray-500 italic">No text responses yet</p>
                        ) : (
                          <div className="space-y-3 max-h-96 overflow-y-auto">
                            {result.textResponses.map((response) => (
                              <div key={response.id} className="bg-gray-50 p-3 rounded-md">
                                <div className="flex justify-between items-start mb-2">
                                  <span className="text-xs text-gray-500">
                                    {response.user.name || 'Anonymous'} ({response.user.email})
                                  </span>
                                  <span className="text-xs text-gray-400">
                                    {new Date(response.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                                <p className="text-sm text-gray-900">
                                  {response.textValue || 'No response'}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}