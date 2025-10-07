'use client'

import { useState, useEffect, use } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { useAdminAuth } from '@/lib/admin-auth'
import { PlusIcon, TrashIcon, ArrowLeftIcon, ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import QuestionBuilder from '../../topics/[id]/QuestionBuilder'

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

export default function SurveyQuestionPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const [survey, setSurvey] = useState<Survey | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  
  const router = useRouter()
  const surveyId = resolvedParams.id
  const { isAuthenticated, isLoading, logout } = useAdminAuth()

  useEffect(() => {
    if (isAuthenticated) {
      fetchSurvey()
    }
  }, [isAuthenticated, surveyId])

  const fetchSurvey = async () => {
    try {
      const response = await fetch(`/api/admin/surveys/${surveyId}`, {
        headers: {
          'x-admin-auth': 'true'
        }
      })
      const data = await response.json()
      
      if (response.ok) {
        setSurvey(data.survey)
      } else {
        setError(data.error || 'Failed to fetch survey')
      }
    } catch (error) {
      setError('An error occurred while fetching the survey')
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
                <h1 className="text-2xl font-bold text-gray-900">{survey.title}</h1>
                <p className="text-sm text-gray-500">Topic: {survey.topic.name}</p>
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

          {/* Survey Info */}
          <div className="bg-white shadow rounded-lg mb-6">
            <div className="px-4 py-5 sm:p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-lg font-medium text-gray-900 mb-2">Survey Details</h2>
                  {survey.description && (
                    <p className="text-sm text-gray-600 mb-4">{survey.description}</p>
                  )}
                  <div className="flex items-center space-x-4 text-sm text-gray-500">
                    <span>Survey ID: {survey.id.slice(0, 8)}...</span>
                    <span>Questions: {survey.questions.length}</span>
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
            </div>
          </div>

          {/* Questions Section */}
          <div className="bg-white shadow rounded-lg">
            <div className="px-4 py-5 sm:p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-medium text-gray-900">Questions</h2>
                <QuestionBuilder 
                  surveyId={surveyId}
                  onQuestionCreated={fetchSurvey}
                />
              </div>

              {survey.questions.filter(q => !q.parentId).length === 0 ? (
                <div className="text-center py-12">
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No questions yet</h3>
                  <p className="mt-1 text-sm text-gray-500">Get started by adding your first question.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {survey.questions
                    .filter(q => !q.parentId) // Only show main questions
                    .sort((a, b) => a.order - b.order)
                    .map((question, index) => (
                      <QuestionDisplay 
                        key={question.id} 
                        question={question} 
                        index={index}
                        surveyId={surveyId}
                        onQuestionCreated={fetchSurvey}
                      />
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Component to display individual questions with sub-questions
function QuestionDisplay({ 
  question, 
  index, 
  surveyId, 
  onQuestionCreated 
}: { 
  question: Question
  index: number
  surveyId: string
  onQuestionCreated: () => void
}) {
  const [showSubQuestions, setShowSubQuestions] = useState(true)
  const hasSubQuestions = question.subQuestions && question.subQuestions.length > 0

  const QUESTION_TYPES = [
    { value: 'TEXT', label: 'Text Input' },
    { value: 'TEXTAREA', label: 'Long Text' },
    { value: 'NUMBER', label: 'Number' },
    { value: 'EMAIL', label: 'Email' },
    { value: 'DATE', label: 'Date' },
    { value: 'SINGLE_CHOICE', label: 'Single Choice' },
    { value: 'MULTIPLE_CHOICE', label: 'Multiple Choice' }
  ]

  return (
    <div className="border border-gray-200 rounded-lg p-6 bg-white">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-2">
            <span className="bg-gray-100 text-gray-800 text-xs font-medium px-2.5 py-0.5 rounded">
              #{index + 1}
            </span>
            <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
              {QUESTION_TYPES.find(t => t.value === question.type)?.label}
            </span>
            {question.required && (
              <span className="bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded">
                Required
              </span>
            )}
            {hasSubQuestions && (
              <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 rounded">
                Has Sub-Questions
              </span>
            )}
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">{question.title}</h3>
          {question.description && (
            <p className="text-sm text-gray-600 mb-3">{question.description}</p>
          )}
          
          {question.options.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-medium text-gray-700">Options:</p>
              <div className="space-y-1">
                {question.options
                  .sort((a, b) => a.order - b.order)
                  .map((option) => {
                    return (
                      <div key={option.id} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                        <span className="text-sm text-gray-800">{option.text}</span>
                      </div>
                    )
                  })
                }
              </div>
            </div>
          )}
        </div>
        {hasSubQuestions && (
          <button
            onClick={() => setShowSubQuestions(!showSubQuestions)}
            className="ml-4 p-1 text-gray-400 hover:text-gray-600 cursor-pointer"
          >
            {showSubQuestions ? <ChevronDownIcon className="h-5 w-5" /> : <ChevronRightIcon className="h-5 w-5" />}
          </button>
        )}
      </div>

      {/* Sub-Questions */}
      {hasSubQuestions && showSubQuestions && (
        <div className="mt-6 border-t pt-4">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-md font-medium text-purple-900">Sub-Questions</h4>
          </div>
          <div className="space-y-4">
            {question.subQuestions
              ?.sort((a, b) => a.order - b.order)
              .map((subQuestion, subIndex) => (
                <div key={subQuestion.id} className="bg-purple-50 border border-purple-200 rounded-lg p-4 ml-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2.5 py-0.5 rounded">
                      Sub #{subIndex + 1}
                    </span>
                    <span className="bg-blue-100 text-blue-800 text-xs font-medium px-2.5 py-0.5 rounded">
                      {QUESTION_TYPES.find(t => t.value === subQuestion.type)?.label}
                    </span>
                    {subQuestion.required && (
                      <span className="bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded">
                        Required
                      </span>
                    )}
                    {/* Conditions feature not implemented yet */}
                  </div>
                  <h4 className="text-md font-medium text-gray-900 mb-1">{subQuestion.title}</h4>
                  {subQuestion.description && (
                    <p className="text-sm text-gray-600 mb-2">{subQuestion.description}</p>
                  )}
                  {subQuestion.options.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-gray-700">Options:</p>
                      <div className="text-xs text-gray-600">
                        {subQuestion.options
                          .sort((a, b) => a.order - b.order)
                          .map((option, optIndex) => (
                            <span key={option.id} className="mr-2">
                              {optIndex + 1}. {option.text}
                            </span>
                          ))
                        }
                      </div>
                    </div>
                  )}
                </div>
              ))
            }
          </div>
        </div>
      )}

      {/* Add Sub-Questions */}
      {['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(question.type) && (
        <div className="mt-4 border-t pt-4">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Add Sub-Questions</h4>
          <div className="space-y-2">
            {question.options.map((option) => (
              <QuestionBuilder
                key={`${question.id}-${option.id}`}
                surveyId={surveyId}
                parentQuestion={question}
                parentOption={option}
                onQuestionCreated={onQuestionCreated}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}