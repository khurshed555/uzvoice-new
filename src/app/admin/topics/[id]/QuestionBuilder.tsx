'use client'

import { useState } from 'react'
import { PlusIcon, TrashIcon, ChevronDownIcon, ChevronRightIcon } from '@heroicons/react/24/outline'

interface QuestionOption {
  id?: string
  text: string
  order: number
}

interface Question {
  id?: string
  title: string
  description?: string
  type: string
  required: boolean
  order: number
  options: QuestionOption[]
  subQuestions?: Question[]
  parentId?: string
}

interface QuestionBuilderProps {
  topicId?: string // Keep for backwards compatibility
  surveyId?: string // New prop
  onQuestionCreated: () => void
  parentQuestion?: Question
  parentOption?: QuestionOption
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

export default function QuestionBuilder({ 
  topicId, 
  surveyId, 
  onQuestionCreated, 
  parentQuestion, 
  parentOption 
}: QuestionBuilderProps) {
  const [showForm, setShowForm] = useState(false)
  const [questionForm, setQuestionForm] = useState<Question>({
    title: '',
    description: '',
    type: 'TEXT',
    required: false,
    order: 0,
    options: [{ text: '', order: 0 }],
    subQuestions: []
  })
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const addOption = () => {
    setQuestionForm(prev => ({
      ...prev,
      options: [...prev.options, { text: '', order: prev.options.length }]
    }))
  }

  const removeOption = (index: number) => {
    if (questionForm.options.length > 1) {
      setQuestionForm(prev => ({
        ...prev,
        options: prev.options.filter((_, i) => i !== index)
      }))
    }
  }

  const updateOption = (index: number, value: string) => {
    setQuestionForm(prev => ({
      ...prev,
      options: prev.options.map((option, i) => i === index ? { ...option, text: value } : option)
    }))
  }

  const createQuestion = async () => {
    if (!questionForm.title.trim()) return
    
    setCreating(true)
    setError('')
    
    try {
      const payload: any = {
        ...(topicId && { topicId }), // Use topicId if provided (backwards compatibility)
        ...(surveyId && { surveyId }), // Use surveyId if provided (new structure)
        title: questionForm.title,
        description: questionForm.description,
        type: questionForm.type,
        required: questionForm.required,
        ...(parentQuestion && { parentId: parentQuestion.id }),
        ...((['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(questionForm.type)) && {
          options: questionForm.options
            .filter(opt => opt.text.trim())
            .map((opt, index) => ({ text: opt.text, order: index }))
        }),
        ...(parentQuestion && parentOption && {
          conditions: [{
            triggerOptionId: parentOption.id
          }]
        })
      }

      const response = await fetch('/api/admin/questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-auth': 'true'
        },
        body: JSON.stringify(payload)
      })
      
      const data = await response.json()
      
      if (response.ok) {
        onQuestionCreated()
        resetForm()
        setShowForm(false)
      } else {
        setError(data.error || 'Failed to create question')
      }
    } catch (error) {
      setError('An error occurred while creating the question')
    } finally {
      setCreating(false)
    }
  }

  const resetForm = () => {
    setQuestionForm({
      title: '',
      description: '',
      type: 'TEXT',
      required: false,
      order: 0,
      options: [{ text: '', order: 0 }],
      subQuestions: []
    })
  }

  const requiresOptions = ['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(questionForm.type)
  const isSubQuestion = !!parentQuestion

  return (
    <div className={`border-l-2 ${isSubQuestion ? 'border-blue-200 ml-8 pl-4' : 'border-transparent'}`}>
      {!showForm ? (
        <button
          onClick={() => setShowForm(true)}
          className={`flex items-center space-x-2 px-4 py-2 rounded-md transition-colors cursor-pointer ${
            isSubQuestion 
              ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 border-2 border-dashed border-blue-300' 
              : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-2 border-dashed border-indigo-300'
          }`}
        >
          <PlusIcon className="h-4 w-4" />
          <span>
            {isSubQuestion ? 'Add Sub-Question' : 'Add Question'}
          </span>
          {isSubQuestion && parentOption && (
            <span className="text-xs bg-blue-200 px-2 py-1 rounded">
              When "{parentOption.text}" is selected
            </span>
          )}
        </button>
      ) : (
        <div className={`border-2 rounded-lg p-6 ${
          isSubQuestion ? 'border-blue-200 bg-blue-50' : 'border-gray-200 bg-white'
        }`}>
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-lg font-medium text-gray-900">
              {isSubQuestion ? 'Add Sub-Question' : 'Add New Question'}
            </h4>
            <button
              onClick={() => {
                setShowForm(false)
                resetForm()
              }}
              className="text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              ✕
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          {isSubQuestion && parentOption && (
            <div className="mb-4 p-3 bg-blue-100 border border-blue-300 rounded">
              <p className="text-sm text-blue-800">
                <strong>Conditional Question:</strong> This question will only be shown when 
                the user selects "{parentOption.text}" in the parent question.
              </p>
            </div>
          )}
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Question Title *
              </label>
              <input
                type="text"
                value={questionForm.title}
                onChange={(e) => setQuestionForm(prev => ({ ...prev, title: e.target.value }))}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white cursor-pointer"
                placeholder="Enter question title"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description (Optional)
              </label>
              <textarea
                rows={2}
                value={questionForm.description}
                onChange={(e) => setQuestionForm(prev => ({ ...prev, description: e.target.value }))}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white cursor-pointer"
                placeholder="Add a description to help users understand this question"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Question Type *
              </label>
              <select
                value={questionForm.type}
                onChange={(e) => {
                  setQuestionForm(prev => ({ 
                    ...prev, 
                    type: e.target.value,
                    options: [{ text: '', order: 0 }] // Reset options when type changes
                  }))
                }}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white cursor-pointer"
              >
                {QUESTION_TYPES.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id={`required-${isSubQuestion ? 'sub' : 'main'}`}
                checked={questionForm.required}
                onChange={(e) => setQuestionForm(prev => ({ ...prev, required: e.target.checked }))}
                className="mr-2 cursor-pointer"
              />
              <label htmlFor={`required-${isSubQuestion ? 'sub' : 'main'}`} className="text-sm font-medium text-gray-700 cursor-pointer">
                Required question
              </label>
            </div>

            {requiresOptions && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Options *
                </label>
                <div className="space-y-2">
                  {questionForm.options.map((option, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={option.text}
                        onChange={(e) => updateOption(index, e.target.value)}
                        className="flex-1 px-3 py-2 border-2 border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 bg-white cursor-pointer"
                        placeholder={`Option ${index + 1}`}
                      />
                      {questionForm.options.length > 1 && (
                        <button
                          onClick={() => removeOption(index)}
                          className="text-red-600 hover:text-red-800 cursor-pointer"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={addOption}
                    className="text-indigo-600 hover:text-indigo-800 text-sm font-medium cursor-pointer"
                  >
                    + Add Option
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end mt-6 space-x-2">
            <button
              onClick={() => {
                setShowForm(false)
                resetForm()
              }}
              className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={createQuestion}
              disabled={creating || !questionForm.title.trim()}
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {creating ? 'Creating...' : `Create ${isSubQuestion ? 'Sub-' : ''}Question`}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}