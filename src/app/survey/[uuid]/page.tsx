'use client'

import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'

interface Survey {
  id: string
  uuid: string
  title: string
  description?: string
  isPublic: boolean
  topic: {
    name: string
  }
  clan?: {
    name: string
  }
  group?: {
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
}

export default function PublicSurveyPage({ params }: { params: Promise<{ uuid: string }> }) {
  const resolvedParams = use(params)
  const [survey, setSurvey] = useState<Survey | null>(null)
  const [responses, setResponses] = useState<Response[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [userInfo, setUserInfo] = useState({ name: '', email: '' })
  const [needsAuth, setNeedsAuth] = useState(false)
  const [alreadyAnswered, setAlreadyAnswered] = useState(false)
  const router = useRouter()

  useEffect(() => {
    fetchSurvey()
  }, [resolvedParams.uuid])

  const fetchSurvey = async () => {
    try {
      const response = await fetch(`/api/survey/${resolvedParams.uuid}`)
      const data = await response.json()
      
      if (response.ok) {
        const survey = data.survey
        const hasUserResponse = data.hasUserResponse
        
        setSurvey(survey)
        setAlreadyAnswered(hasUserResponse)
        
        // Check if private survey requires authentication
        if (!survey.isPublic && !hasUserResponse) {
          // Check if user is logged in by trying to access a protected endpoint
          try {
            const authResponse = await fetch('/api/surveys', {
              headers: {
                'Content-Type': 'application/json'
              }
            })
            
            if (authResponse.status === 401) {
              setNeedsAuth(true)
            }
          } catch (authError) {
            setNeedsAuth(true)
          }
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

  const handleResponseChange = (questionId: string, value: string | null, optionId?: string) => {
    setResponses(prev => {
      const existingIndex = prev.findIndex(r => r.questionId === questionId)
      const newResponse: Response = {
        questionId,
        textValue: !optionId ? value || undefined : undefined,
        optionId: optionId || undefined
      }

      if (existingIndex >= 0) {
        const updated = [...prev]
        updated[existingIndex] = newResponse
        return updated
      } else {
        return [...prev, newResponse]
      }
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!survey) return

    // Validate required questions
    const requiredQuestions = survey.questions.filter(q => q.required)
    const answeredQuestionIds = responses.map(r => r.questionId)
    
    for (const requiredQ of requiredQuestions) {
      if (!answeredQuestionIds.includes(requiredQ.id)) {
        setError(`Please answer the required question: "${requiredQ.title}"`)
        return
      }
    }

    setSubmitting(true)
    setError('')

    try {
      const response = await fetch(`/api/survey/${resolvedParams.uuid}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          responses,
          userInfo
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(true)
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
    const currentResponse = responses.find(r => r.questionId === question.id)

    return (
      <div key={question.id} className="mb-6 p-4 bg-gray-50 rounded-lg">
        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-900 mb-1">
            {question.title}
            {question.required && <span className="text-red-500 ml-1">*</span>}
          </label>
          {question.description && (
            <p className="text-sm text-gray-600 mb-2">{question.description}</p>
          )}
        </div>

        {question.type === 'MULTIPLE_CHOICE' && (
          <div className="space-y-2">
            {question.options.map((option) => (
              <label key={option.id} className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  name={question.id}
                  value={option.id}
                  checked={currentResponse?.optionId === option.id}
                  onChange={(e) => handleResponseChange(
                    question.id,
                    null,
                    e.target.checked ? option.id : undefined
                  )}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded cursor-pointer"
                />
                <span className="ml-3 text-sm text-gray-900">{option.text}</span>
              </label>
            ))}
          </div>
        )}

        {question.type === 'SINGLE_CHOICE' && (
          <div className="space-y-2">
            {question.options.map((option) => (
              <label key={option.id} className="flex items-center cursor-pointer">
                <input
                  type="radio"
                  name={question.id}
                  value={option.id}
                  checked={currentResponse?.optionId === option.id}
                  onChange={() => handleResponseChange(question.id, null, option.id)}
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 cursor-pointer"
                />
                <span className="ml-3 text-sm text-gray-900">{option.text}</span>
              </label>
            ))}
          </div>
        )}

        {(question.type === 'TEXT' || question.type === 'EMAIL') && (
          <input
            type={question.type === 'EMAIL' ? 'email' : 'text'}
            value={currentResponse?.textValue || ''}
            onChange={(e) => handleResponseChange(question.id, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
            placeholder={`Enter your ${question.type.toLowerCase()}`}
          />
        )}

        {question.type === 'TEXTAREA' && (
          <textarea
            value={currentResponse?.textValue || ''}
            onChange={(e) => handleResponseChange(question.id, e.target.value)}
            rows={4}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Enter your response"
          />
        )}

        {question.type === 'NUMBER' && (
          <input
            type="number"
            value={currentResponse?.textValue || ''}
            onChange={(e) => handleResponseChange(question.id, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
            placeholder="Enter a number"
          />
        )}

        {question.type === 'DATE' && (
          <input
            type="date"
            value={currentResponse?.textValue || ''}
            onChange={(e) => handleResponseChange(question.id, e.target.value)}
            className="w-full p-3 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
          />
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8 text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
            <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Thank You!</h2>
          <p className="text-gray-600 mb-6">
            Your survey response has been submitted successfully.
          </p>
          <button
            onClick={() => router.push('/')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md transition-colors duration-200 cursor-pointer"
          >
            Go Home
          </button>
        </div>
      </div>
    )
  }

  if (alreadyAnswered) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8 text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
            <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Already Completed</h2>
          <p className="text-gray-600 mb-6">
            You have already submitted a response to this survey. Thank you for your participation!
          </p>
          <button
            onClick={() => router.push('/')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md transition-colors duration-200 cursor-pointer"
          >
            Go Home
          </button>
        </div>
      </div>
    )
  }

  if (needsAuth) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8 text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100 mb-4">
            <svg className="h-6 w-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Login Required</h2>
          <p className="text-gray-600 mb-6">
            This survey is private and requires you to be logged in to access it.
          </p>
          <div className="space-y-3">
            <button
              onClick={() => router.push('/login')}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-md transition-colors duration-200 cursor-pointer"
            >
              Login to Access Survey
            </button>
            <button
              onClick={() => router.push('/register')}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-2 px-4 rounded-md transition-colors duration-200 cursor-pointer"
            >
              Create Account
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!survey) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Survey Not Found</h2>
          <p className="text-gray-600">
            {error || 'The survey you are looking for does not exist or is no longer available.'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="bg-white shadow-lg rounded-lg overflow-hidden">
          <div className="bg-indigo-600 px-6 py-4">
            <h1 className="text-2xl font-bold text-white">{survey.title}</h1>
            <div className="flex flex-wrap items-center gap-4 mt-1 text-indigo-100">
              <span>Topic: {survey.topic.name}</span>
              {survey.clan && (
                <span>• Clan: {survey.clan.name}</span>
              )}
              {survey.group && (
                <span>• Group: {survey.group.name}</span>
              )}
            </div>
            {survey.description && (
              <p className="text-indigo-100 mt-2">{survey.description}</p>
            )}
            {survey.group && (
              <div className="mt-3 bg-indigo-500 bg-opacity-50 rounded-lg p-3">
                <div className="flex items-center">
                  <svg className="h-5 w-5 text-indigo-200 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <span className="text-sm text-indigo-100">
                    This survey is exclusive to <strong>{survey.group.name}</strong> group members
                  </span>
                </div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="p-6">
            {error && (
              <div className="mb-4 rounded-md bg-red-50 p-4">
                <div className="text-sm text-red-700">{error}</div>
              </div>
            )}


            <div className="space-y-6">
              {survey.questions.map(renderQuestion)}
            </div>

            <div className="mt-8 flex items-center justify-end space-x-4">
              <button
                type="submit"
                disabled={submitting}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-medium py-3 px-6 rounded-md transition-colors duration-200 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Survey'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}