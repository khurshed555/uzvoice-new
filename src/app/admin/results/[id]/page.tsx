'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeftIcon, ChartBarIcon, UsersIcon } from '@heroicons/react/24/outline'
import { useAdminAuth } from '@/lib/admin-auth'

interface Topic {
  id: string
  name: string
  questions: Question[]
}

interface Question {
  id: string
  title: string
  type: string
  required: boolean
  order: number
  options: any[]
  responses: any[]
}

interface QuestionStats {
  questionTitle: string
  questionType: string
  totalResponses: number
  uniqueUsers: number
  responses: any[]
  optionCounts: Record<string, {
    text: string
    count: number
    percentage: string
  }>
}

interface SurveyResults {
  topic: Topic
  stats: {
    totalResponses: number
    questionStats: Record<string, QuestionStats>
  }
}

export default function AdminResultsPage() {
  const { isAuthenticated, isLoading, logout } = useAdminAuth()
  const [results, setResults] = useState<SurveyResults | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const router = useRouter()
  const params = useParams()
  const topicId = params.id as string

  useEffect(() => {
    if (isAuthenticated) {
      fetchResults()
    }
  }, [isAuthenticated, topicId])

  const fetchResults = async () => {
    try {
      const response = await fetch(`/api/admin/results?topicId=${topicId}`, {
        headers: {
          'x-admin-auth': 'true'
        }
      })
      const data = await response.json()
      
      if (response.ok) {
        setResults(data)
      } else {
        setError(data.error || 'Failed to fetch results')
      }
    } catch (error) {
      setError('An error occurred while fetching results')
    } finally {
      setLoading(false)
    }
  }

  const renderQuestionResults = (question: Question, stats: QuestionStats) => {
    switch (question.type) {
      case 'SINGLE_CHOICE':
      case 'MULTIPLE_CHOICE':
        return (
          <div className="space-y-3">
            {Object.entries(stats.optionCounts).map(([optionId, data]) => (
              <div key={optionId} className="bg-gray-50 p-3 rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium text-gray-900">{data.text}</span>
                  <span className="text-sm text-gray-600">
                    {data.count} responses ({data.percentage}%)
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${data.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        )
      
      case 'TEXT':
      case 'TEXTAREA':
      case 'EMAIL':
      case 'NUMBER':
      case 'DATE':
        return (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {stats.responses.map((response, index) => (
              <div key={index} className="bg-gray-50 p-3 rounded-lg">
                <div className="text-sm text-gray-600 mb-1">
                  From: {response.user.name || response.user.email}
                </div>
                <div className="text-gray-900 font-medium">
                  {response.textValue || 'No response'}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {new Date(response.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )
      
      default:
        return <div className="text-gray-500">Unsupported question type</div>
    }
  }

  if (!isAuthenticated || isLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!results) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Results not found</h3>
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
              <h1 className="text-2xl font-bold text-gray-900">
                Survey Results: {results.topic.name}
              </h1>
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

          {/* Overview Stats */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <UsersIcon className="h-6 w-6 text-gray-400" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Total Responses
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {results.stats.totalResponses}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <ChartBarIcon className="h-6 w-6 text-gray-400" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Questions
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {results.topic.questions.length}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <ChartBarIcon className="h-6 w-6 text-gray-400" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Avg Response Rate
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {results.topic.questions.length > 0 
                          ? Math.round(
                              Object.values(results.stats.questionStats).reduce((sum, stat) => 
                                sum + stat.uniqueUsers, 0
                              ) / results.topic.questions.length
                            )
                          : 0
                        }
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Question Results */}
          <div className="space-y-6">
            {results.topic.questions
              .sort((a, b) => a.order - b.order)
              .map((question, index) => {
                const stats = results.stats.questionStats[question.id]
                if (!stats) return null

                return (
                  <div key={question.id} className="bg-white shadow rounded-lg p-6">
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {index + 1}. {question.title}
                        </h3>
                        <div className="flex space-x-2">
                          <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
                            {question.type.replace('_', ' ').toLowerCase()}
                          </span>
                          {question.required && (
                            <span className="bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded">
                              Required
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-sm text-gray-600">
                        {stats.uniqueUsers} unique responses • {stats.totalResponses} total responses
                      </div>
                    </div>
                    
                    {stats.totalResponses > 0 ? (
                      renderQuestionResults(question, stats)
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        No responses for this question yet
                      </div>
                    )}
                  </div>
                )
              })}
          </div>

          {results.topic.questions.length === 0 && (
            <div className="text-center py-12">
              <div className="bg-white shadow rounded-lg p-8">
                <h3 className="text-lg font-medium text-gray-900 mb-2">No questions found</h3>
                <p className="text-sm text-gray-500">
                  This survey doesn't have any questions yet.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}