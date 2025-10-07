'use client'

import { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { 
  ClipboardDocumentListIcon, 
  UserGroupIcon, 
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ArrowRightIcon,
  ChartBarIcon,
  UsersIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline'

export default function UserDashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [userData, setUserData] = useState<any>(null)
  const [clanMemberships, setClanMemberships] = useState<any[]>([])
  const [clanSurveys, setClanSurveys] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    if (status === 'loading') return
    if (!session) {
      router.push('/login')
      return
    }
    fetchUserData()
  }, [session, status, router])

  const fetchUserData = async () => {
    try {
      // Fetch user profile and clan memberships
      const [userResponse, clansResponse] = await Promise.all([
        fetch('/api/user/profile'),
        fetch('/api/user/clans')
      ])

      if (userResponse.ok) {
        const userData = await userResponse.json()
        setUserData(userData.user)
      }

      if (clansResponse.ok) {
        const clansData = await clansResponse.json()
        setClanMemberships(clansData.memberships)
        
        // Fetch surveys for each clan
        const surveyPromises = clansData.memberships.map(async (membership: any) => {
          const surveyResponse = await fetch(`/api/clans/${membership.clan.id}/surveys`)
          if (surveyResponse.ok) {
            const surveyData = await surveyResponse.json()
            return {
              clan: surveyData.clan,
              surveys: surveyData.surveys
            }
          }
          return { clan: membership.clan, surveys: [] }
        })

        const surveysData = await Promise.all(surveyPromises)
        setClanSurveys(surveysData)
      }
    } catch (error) {
      setError('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  const getAge = (birthday: any) => {
    const birthDate = new Date(birthday)
    const today = new Date()
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age
  }

  const getSurveyStats = () => {
    const allSurveys = clanSurveys.flatMap((cs: any) => cs.surveys)
    const total = allSurveys.length
    const completed = allSurveys.filter((s: any) => s.hasUserResponse).length
    const pending = total - completed
    const newSurveys = allSurveys.filter((s: any) => {
      if (!s.createdAt) return false
      const createdAt = new Date(s.createdAt)
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      return createdAt > weekAgo && !s.hasUserResponse
    }).length

    return { total, completed, pending, newSurveys }
  }

  const handleLogout = () => {
    signOut({ callbackUrl: '/login' })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    )
  }

  if (!userData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to load profile</h3>
          <button
            onClick={() => router.push('/login')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md"
          >
            Back to Login
          </button>
        </div>
      </div>
    )
  }

  const stats = getSurveyStats()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">UzVoice Dashboard</h1>
              <p className="text-sm text-gray-500">Welcome back, {userData.name}!</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-sm font-medium text-gray-900">{userData.name}</div>
                <div className="text-xs text-gray-500">{userData.email}</div>
              </div>
              <button
                onClick={handleLogout}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="-mb-px flex space-x-8">
            {[
              { key: 'overview', label: 'Overview', icon: ChartBarIcon },
              { key: 'surveys', label: 'My Surveys', icon: DocumentTextIcon },
              { key: 'clans', label: 'My Clans', icon: UsersIcon }
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`${
                  activeTab === key
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {error && (
            <div className="mb-4 rounded-md bg-red-50 p-4">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          )}

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="p-5">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <ClipboardDocumentListIcon className="h-6 w-6 text-gray-400" />
                      </div>
                      <div className="ml-5 w-0 flex-1">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500 truncate">Total Surveys</dt>
                          <dd className="text-lg font-medium text-gray-900">{stats.total}</dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="p-5">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <CheckCircleIcon className="h-6 w-6 text-green-400" />
                      </div>
                      <div className="ml-5 w-0 flex-1">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500 truncate">Completed</dt>
                          <dd className="text-lg font-medium text-gray-900">{stats.completed}</dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="p-5">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <ClockIcon className="h-6 w-6 text-yellow-400" />
                      </div>
                      <div className="ml-5 w-0 flex-1">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500 truncate">Pending</dt>
                          <dd className="text-lg font-medium text-gray-900">{stats.pending}</dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white overflow-hidden shadow rounded-lg">
                  <div className="p-5">
                    <div className="flex items-center">
                      <div className="flex-shrink-0">
                        <ExclamationTriangleIcon className="h-6 w-6 text-red-400" />
                      </div>
                      <div className="ml-5 w-0 flex-1">
                        <dl>
                          <dt className="text-sm font-medium text-gray-500 truncate">New This Week</dt>
                          <dd className="text-lg font-medium text-gray-900">{stats.newSurveys}</dd>
                        </dl>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Profile Info */}
              <div className="bg-white shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Profile Information</h3>
                  <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Name</dt>
                      <dd className="mt-1 text-sm text-gray-900">{userData.name}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Email</dt>
                      <dd className="mt-1 text-sm text-gray-900">{userData.email}</dd>
                    </div>
                    {userData.birthday && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Age</dt>
                        <dd className="mt-1 text-sm text-gray-900">{getAge(userData.birthday)} years old</dd>
                      </div>
                    )}
                    {userData.gender && (
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Gender</dt>
                        <dd className="mt-1 text-sm text-gray-900">{userData.gender}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Member Since</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {new Date(userData.createdAt).toLocaleDateString()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Clans</dt>
                      <dd className="mt-1 text-sm text-gray-900">{clanMemberships.length} clan(s)</dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Recent Surveys */}
              <div className="bg-white shadow rounded-lg">
                <div className="px-4 py-5 sm:p-6">
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Surveys</h3>
                  {stats.total === 0 ? (
                    <div className="text-center py-12">
                      <ClipboardDocumentListIcon className="mx-auto h-12 w-12 text-gray-400" />
                      <h3 className="mt-2 text-sm font-medium text-gray-900">No surveys available</h3>
                      <p className="mt-1 text-sm text-gray-500">Join a clan to start participating in surveys.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {clanSurveys.slice(0, 3).flatMap((cs: any) => 
                        cs.surveys.slice(0, 2).map((survey: any) => (
                          <div key={survey.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                            <div className="flex-1">
                              <h4 className="text-sm font-medium text-gray-900">{survey.title}</h4>
                              <p className="text-xs text-gray-500">
                                {cs.clan.name} • {survey.topic.name}
                                {survey.group && ` • ${survey.group.name}`}
                              </p>
                            </div>
                            <div className="flex items-center space-x-3">
                              {survey.hasUserResponse ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  <CheckCircleIcon className="h-3 w-3 mr-1" />
                                  Completed
                                </span>
                              ) : (
                                <button
                                  onClick={() => router.push(`/survey/${survey.uuid}`)}
                                  className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200"
                                >
                                  Take Survey
                                  <ArrowRightIcon className="h-3 w-3 ml-1" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Surveys Tab */}
          {activeTab === 'surveys' && (
            <div className="space-y-6">
              {clanSurveys.length === 0 ? (
                <div className="bg-white shadow rounded-lg">
                  <div className="px-4 py-12 text-center">
                    <ClipboardDocumentListIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No surveys available</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Join a clan to start participating in surveys.
                    </p>
                  </div>
                </div>
              ) : (
                clanSurveys.map((clanSurvey: any) => (
                  <div key={clanSurvey.clan.id} className="bg-white shadow rounded-lg">
                    <div className="px-4 py-5 sm:p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="text-lg font-medium text-gray-900">{clanSurvey.clan.name}</h3>
                          {clanSurvey.clan.description && (
                            <p className="text-sm text-gray-500">{clanSurvey.clan.description}</p>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-sm text-gray-500">
                            {clanSurvey.surveys.length} survey(s)
                          </div>
                        </div>
                      </div>

                      {clanSurvey.surveys.length === 0 ? (
                        <div className="text-center py-8">
                          <ClipboardDocumentListIcon className="mx-auto h-8 w-8 text-gray-400" />
                          <p className="mt-2 text-sm text-gray-500">No surveys available in this clan yet.</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                          {clanSurvey.surveys.map((survey: any) => (
                            <div key={survey.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                              <div className="mb-3">
                                <h4 className="text-sm font-medium text-gray-900 mb-1">{survey.title}</h4>
                                {survey.description && (
                                  <p className="text-xs text-gray-600 mb-2">{survey.description}</p>
                                )}
                                <div className="flex flex-wrap gap-1 mb-2">
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                    {survey.topic.name}
                                  </span>
                                  {survey.group && (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                                      <UserGroupIcon className="h-3 w-3 mr-1" />
                                      {survey.group.name}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-gray-500">
                                  {survey.questions.length} question(s) • {survey._count.responses} response(s)
                                </p>
                              </div>

                              <div className="flex items-center justify-between">
                                {survey.hasUserResponse ? (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                    <CheckCircleIcon className="h-3 w-3 mr-1" />
                                    Completed
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => router.push(`/survey/${survey.uuid}`)}
                                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2 px-4 rounded-md transition-colors flex items-center justify-center"
                                  >
                                    Take Survey
                                    <ArrowRightIcon className="h-4 w-4 ml-2" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Clans Tab */}
          {activeTab === 'clans' && (
            <div className="space-y-6">
              {clanMemberships.length === 0 ? (
                <div className="bg-white shadow rounded-lg">
                  <div className="px-4 py-12 text-center">
                    <UserGroupIcon className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">No clan memberships</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Join a clan using a clan UUID to start participating in surveys.
                    </p>
                    <button
                      onClick={() => router.push('/clans')}
                      className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium"
                    >
                      Browse Clans
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {clanMemberships.map((membership: any) => (
                    <div key={membership.id} className="bg-white shadow rounded-lg">
                      <div className="px-4 py-5 sm:p-6">
                        <div className="mb-4">
                          <h3 className="text-lg font-medium text-gray-900">{membership.clan.name}</h3>
                          {membership.clan.description && (
                            <p className="text-sm text-gray-600 mt-1">{membership.clan.description}</p>
                          )}
                        </div>
                        
                        <div className="space-y-2 mb-4">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Role:</span>
                            <span className={`font-medium ${
                              membership.role === 'ADMIN' ? 'text-purple-600' :
                              membership.role === 'MODERATOR' ? 'text-blue-600' :
                              'text-gray-900'
                            }`}>
                              {membership.role}
                            </span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Joined:</span>
                            <span className="text-gray-900">
                              {new Date(membership.joinedAt).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-500">Surveys:</span>
                            <span className="text-gray-900">
                              {clanSurveys.find((cs: any) => cs.clan.id === membership.clan.id)?.surveys.length || 0}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => router.push(`/clans/${membership.clan.id}/surveys`)}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2 px-4 rounded-md transition-colors"
                        >
                          View Clan Surveys
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
