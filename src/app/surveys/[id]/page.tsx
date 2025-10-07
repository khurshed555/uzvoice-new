'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'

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
  options: QuestionOption[]
}

interface QuestionOption {
  id: string
  text: string
  order: number
}

interface Response {
  questionId: string
  textValue?: string
  optionId?: string
  multipleChoiceIds?: string[]
}

export default function SurveyTakePage() {
  const [topic, setTopic] = useState<Topic | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [responses, setResponses] = useState<Record<string, Response>>({})
  const [submitted, setSubmitted] = useState(false)
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const topicId = params.id as string

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/login')
      return
    }
    fetchSurvey()
  }, [session, status, router, topicId])

  const fetchSurvey = async () => {
    try {
      const response = await fetch('/api/surveys')
      const data = await response.json()
      
      if (response.ok) {
        const foundTopic = data.topics.find((t: Topic) => t.id === topicId)
        if (foundTopic) {
          setTopic(foundTopic)
        } else {
          setError('Survey not found')
        }
      } else {
        setError(data.error || 'Failed to fetch survey')
      }
    } catch (error) {
      setError('An error occurred while fetching the survey')
    } finally {
      setLoading(false)
    }
  }

  const updateResponse = (questionId: string, update: Partial<Response>) => {
    setResponses(prev => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        questionId,
        ...update
      }
    }))
  }

  const handleTextChange = (questionId: string, value: string) => {
    updateResponse(questionId, { textValue: value })
  }

  const handleSingleChoice = (questionId: string, optionId: string) => {
    updateResponse(questionId, { optionId })
  }

  const handleMultipleChoice = (questionId: string, optionId: string, checked: boolean) => {
    const currentResponse = responses[questionId]
    let multipleChoiceIds = currentResponse?.multipleChoiceIds || []
    
    if (checked) {
      multipleChoiceIds = [...multipleChoiceIds, optionId]
    } else {
      multipleChoiceIds = multipleChoiceIds.filter(id => id !== optionId)
    }
    
    updateResponse(questionId, { multipleChoiceIds })
  }

  const validateResponses = (): string | null => {
    if (!topic) return 'Survey not loaded'
    
    const requiredQuestions = topic.questions.filter(q => q.required)
    
    for (const question of requiredQuestions) {
      const response = responses[question.id]
      
      if (!response) {
        return `Please answer the required question: "${question.title}"`
      }
      
      if (question.type === 'MULTIPLE_CHOICE' && (!response.multipleChoiceIds || response.multipleChoiceIds.length === 0)) {
        return `Please select at least one option for: "${question.title}"`
      }
      
      if (question.type === 'SINGLE_CHOICE' && !response.optionId) {
        return `Please select an option for: "${question.title}"`
      }
      
      if (['TEXT', 'TEXTAREA', 'NUMBER', 'EMAIL', 'DATE'].includes(question.type) && !response.textValue?.trim()) {
        return `Please provide an answer for: "${question.title}"`
      }
    }
    
    return null
  }

  const submitSurvey = async () => {
    const validationError = validateResponses()
    if (validationError) {
      setError(validationError)
      return
    }
    
    setSubmitting(true)
    setError('')
    
    try {
      // Convert responses to the format expected by the API
      const formattedResponses = Object.values(responses).map(response => {
        if (response.multipleChoiceIds && response.multipleChoiceIds.length > 0) {
          // For multiple choice, create separate responses for each selected option
          return response.multipleChoiceIds.map(optionId => ({
            questionId: response.questionId,
            optionId
          }))
        } else {
          return {
            questionId: response.questionId,
            textValue: response.textValue,
            optionId: response.optionId
          }
        }
      }).flat()

      const submitResponse = await fetch('/api/surveys/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          topicId,
          responses: formattedResponses
        })
      })
      
      const data = await submitResponse.json()
      
      if (submitResponse.ok) {
        setSubmitted(true)
      } else {
        setError(data.error || 'Failed to submit survey')
      }
    } catch (error) {
      setError('An error occurred while submitting the survey')
    } finally {
      setSubmitting(false)
    }
  }

  const renderQuestion = (question: Question) => {
    const response = responses[question.id]
    
    switch (question.type) {
      case 'TEXT':
      case 'EMAIL':
        return (
          <input
            type={question.type === 'EMAIL' ? 'email' : 'text'}
            className="w-full px-3 py-2 border-2 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
            value={response?.textValue || ''}
            onChange={(e) => handleTextChange(question.id, e.target.value)}
            placeholder={`Enter your ${question.type.toLowerCase()}`}
          />
        )
      
      case 'TEXTAREA':
        return (
          <textarea
            rows={4}
            className="w-full px-3 py-2 border-2 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
            value={response?.textValue || ''}
            onChange={(e) => handleTextChange(question.id, e.target.value)}
            placeholder="Enter your response"
          />
        )
      
      case 'NUMBER':
        return (
          <input
            type="number"
            className="w-full px-3 py-2 border-2 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
            value={response?.textValue || ''}
            onChange={(e) => handleTextChange(question.id, e.target.value)}
            placeholder="Enter a number"
          />
        )
      
      case 'DATE':
        return (
          <input
            type="date"
            className="w-full px-3 py-2 border-2 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white"
            value={response?.textValue || ''}
            onChange={(e) => handleTextChange(question.id, e.target.value)}
          />
        )
      
      case 'SINGLE_CHOICE':
        return (
          <div className="space-y-2">
            {question.options.sort((a, b) => a.order - b.order).map((option) => (
              <label key={option.id} className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name={question.id}
                  value={option.id}
                  checked={response?.optionId === option.id}
                  onChange={() => handleSingleChoice(question.id, option.id)}
                  className="text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="text-gray-700">{option.text}</span>
              </label>
            ))}
          </div>
        )
      
      case 'MULTIPLE_CHOICE':
        return (
          <div className="space-y-2">
            {question.options.sort((a, b) => a.order - b.order).map((option) => (
              <label key={option.id} className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={response?.multipleChoiceIds?.includes(option.id) || false}
                  onChange={(e) => handleMultipleChoice(question.id, option.id, e.target.checked)}
                  className="text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="text-gray-700">{option.text}</span>
              </label>
            ))}
          </div>
        )
      
      default:
        return <div className="text-gray-500">Unsupported question type</div>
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

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full">
          <div className="bg-white shadow-2xl rounded-2xl p-8 text-center">
            <div className="mx-auto h-16 w-16 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center mb-4 shadow-lg">
              <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Survey Submitted!</h2>
            <p className="text-gray-600 mb-6">Thank you for your responses. Your feedback is valuable to us.</p>
            <Link
              href="/surveys"
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md transition-colors"
            >
              Back to Surveys
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (!topic) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Survey not found</h3>
          <Link
            href="/surveys"
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md"
          >
            Back to Surveys
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/surveys" className="text-indigo-600 hover:text-indigo-900 mr-4">
                ← Back to Surveys
              </Link>
              <h1 className="text-2xl font-bold text-gray-900">{topic.name}</h1>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          <div className="bg-white shadow rounded-lg p-6">
            <div className="mb-6">
              <h2 className="text-lg font-medium text-gray-900 mb-2">Survey Questions</h2>
              <p className="text-sm text-gray-600">
                Please fill out all required questions marked with an asterisk (*)
              </p>
            </div>

            <div className="space-y-8">
              {topic.questions.sort((a, b) => a.order - b.order).map((question, index) => (
                <div key={question.id} className="border-b border-gray-200 pb-6 last:border-b-0">
                  <div className="mb-4">
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      {index + 1}. {question.title}
                      {question.required && <span className="text-red-500 ml-1">*</span>}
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
                  
                  <div>
                    {renderQuestion(question)}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex justify-end space-x-4">
              <Link
                href="/surveys"
                className="px-6 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
              >
                Cancel
              </Link>
              <button
                onClick={submitSurvey}
                disabled={submitting}
                className="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {submitting ? 'Submitting...' : 'Submit Survey'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}