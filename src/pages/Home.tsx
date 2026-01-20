import { useState, useCallback } from 'react'
import { useNavigate, Routes, Route, useParams } from 'react-router-dom'
import { callAIAgent } from '@/utils/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  BarChart,
  TrendingUp,
  Mail,
  Users,
  Calendar,
  Send,
  Loader2,
  Plus,
  Upload,
  ChevronRight,
  CheckCircle,
  AlertCircle,
  MessageSquare,
  Settings,
  Home as HomeIcon,
  Inbox,
  Edit,
  RefreshCw,
  Eye,
  X,
  Search,
  Filter
} from 'lucide-react'

// ============================================================================
// TypeScript Interfaces (from ACTUAL test responses)
// ============================================================================

// Campaign Orchestrator Response
interface CampaignOrchestratorResult {
  campaign_id: string
  prospects_processed: number
  enriched_prospects: EnrichedProspect[]
  status: string
  summary: string
}

interface EnrichedProspect {
  prospect_name: string
  company: string
  email: string
  research: ProspectResearchResult
  personalized_email: EmailPersonalizationResult
}

// Prospect Research Response
interface ProspectResearchResult {
  prospect_name: string
  company: string
  linkedin_activity: string[]
  twitter_presence: string[]
  company_news: string[]
  recent_achievements: string[]
  pain_points: string[]
  tech_stack: string[]
  research_summary: string
  personalization_hooks: string[]
}

// Email Personalization Response
interface EmailPersonalizationResult {
  subject_lines: string[]
  email_body: string
  opening_hook: string
  value_proposition: string
  cta: string
  personalization_elements: string[]
  email_variants: EmailVariant[]
}

interface EmailVariant {
  variant_name: string
  subject: string
  body: string
}

// Email Sender Response
interface EmailSenderResult {
  campaign_id: string
  total_emails: number
  emails_sent: number
  emails_failed: number
  delivery_report: DeliveryReport[]
  batch_summary: string
  next_batch_recommended: boolean
}

interface DeliveryReport {
  prospect_name: string
  email: string
  status: string
  timestamp: string
}

// Response Handler Response
interface ResponseHandlerResult {
  total_responses: string
  responses_analyzed: string
  response_breakdown: {
    interested: string
    not_interested: string
    questions: string
    objections: string
  }
  analyzed_responses: AnalyzedResponse[]
  summary: string
}

interface AnalyzedResponse {
  prospect_name: string
  email: string
  intent: 'interested' | 'not_interested' | 'question' | 'objection'
  sentiment: string
  key_points: string[]
  draft_reply: string
  recommended_action: string
}

// Local state types
interface Campaign {
  id: string
  name: string
  description: string
  status: 'draft' | 'generated' | 'sent' | 'active'
  created_at: string
  prospects: EnrichedProspect[]
  sent_count?: number
  response_rate?: number
}

interface Prospect {
  name: string
  email: string
  company: string
}

interface MockResponse {
  id: string
  prospect_name: string
  email: string
  subject: string
  body: string
  intent: 'interested' | 'not_interested' | 'question' | 'objection'
  received_at: string
  draft_reply?: string
}

// ============================================================================
// Agent IDs
// ============================================================================
const AGENT_IDS = {
  CAMPAIGN_ORCHESTRATOR: '696fbfe9d6d0dcaec1115278',
  PROSPECT_RESEARCH: '696fbfa9d6d0dcaec111525d',
  EMAIL_PERSONALIZATION: '696fbfc4d6d0dcaec1115263',
  EMAIL_SENDER: '696fc0091d92f5e2dd227913',
  RESPONSE_HANDLER: '696fc0281d92f5e2dd227920'
}

// ============================================================================
// Mock Data for Demo
// ============================================================================
const MOCK_CAMPAIGNS: Campaign[] = [
  {
    id: 'camp-001',
    name: 'Enterprise SaaS Outreach Q1',
    description: 'Targeting VPs of Engineering at Series B+ SaaS companies',
    status: 'active',
    created_at: '2026-01-15T10:00:00Z',
    prospects: [],
    sent_count: 47,
    response_rate: 12.8
  },
  {
    id: 'camp-002',
    name: 'E-commerce Platform Demo',
    description: 'Mid-market e-commerce CTOs',
    status: 'sent',
    created_at: '2026-01-18T14:30:00Z',
    prospects: [],
    sent_count: 23,
    response_rate: 8.7
  }
]

const MOCK_RESPONSES: MockResponse[] = [
  {
    id: 'resp-001',
    prospect_name: 'Sarah Chen',
    email: 'sarah.chen@techcorp.com',
    subject: 'Re: Loved your post on AI in retail',
    body: 'Hi! This looks interesting. Can we schedule a quick call next week to discuss? I\'m particularly interested in the checkout optimization you mentioned.',
    intent: 'interested',
    received_at: '2026-01-20T09:15:00Z',
    draft_reply: 'Hi Sarah,\n\nThanks for your interest! I\'d love to walk you through how we helped RetailPro achieve those results.\n\nHere\'s my calendar link to book a time that works for you: [Calendly Link]\n\nLooking forward to connecting!\n\nBest,\n[Your Name]'
  },
  {
    id: 'resp-002',
    prospect_name: 'Michael Roberts',
    email: 'mroberts@innovate.io',
    subject: 'Re: Saw your sustainability update',
    body: 'Thanks for reaching out, but we\'re currently locked into our existing vendor contract for the next 18 months.',
    intent: 'objection',
    received_at: '2026-01-20T11:42:00Z'
  },
  {
    id: 'resp-003',
    prospect_name: 'Jennifer Park',
    email: 'jpark@startup.co',
    subject: 'Re: Quick idea on AI enhancement',
    body: 'What\'s your pricing structure? Also, do you integrate with Shopify?',
    intent: 'question',
    received_at: '2026-01-19T16:20:00Z'
  }
]

// ============================================================================
// Layout Component
// ============================================================================
function AppLayout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const currentPath = window.location.pathname

  const navItems = [
    { path: '/', label: 'Dashboard', icon: HomeIcon },
    { path: '/inbox', label: 'Inbox', icon: Inbox },
    { path: '/settings', label: 'Settings', icon: Settings }
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navigation */}
      <div className="border-b border-slate-800 bg-slate-900/50 backdrop-blur">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Send className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Outbound AI</h1>
                <p className="text-xs text-slate-400">Sales Automation Platform</p>
              </div>
            </div>
            <nav className="flex items-center gap-2">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = currentPath === item.path
                return (
                  <Button
                    key={item.path}
                    variant={isActive ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => navigate(item.path)}
                    className={isActive ? 'bg-blue-600 hover:bg-blue-700' : 'text-slate-300 hover:text-white'}
                  >
                    <Icon className="w-4 h-4 mr-2" />
                    {item.label}
                  </Button>
                )
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {children}
      </div>
    </div>
  )
}

// ============================================================================
// 1. DASHBOARD
// ============================================================================
function Dashboard() {
  const navigate = useNavigate()
  const [campaigns] = useState<Campaign[]>(MOCK_CAMPAIGNS)
  const [responses] = useState<MockResponse[]>(MOCK_RESPONSES)

  const totalSent = campaigns.reduce((sum, c) => sum + (c.sent_count || 0), 0)
  const avgResponseRate = campaigns.length > 0
    ? campaigns.reduce((sum, c) => sum + (c.response_rate || 0), 0) / campaigns.length
    : 0
  const meetingsBooked = responses.filter(r => r.intent === 'interested').length
  const pendingFollowups = responses.filter(r => !r.draft_reply).length

  const getIntentColor = (intent: string) => {
    switch (intent) {
      case 'interested': return 'bg-green-500/10 text-green-400 border-green-500/20'
      case 'question': return 'bg-blue-500/10 text-blue-400 border-blue-500/20'
      case 'objection': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
      case 'not_interested': return 'bg-red-500/10 text-red-400 border-red-500/20'
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/10 text-green-400 border-green-500/20'
      case 'sent': return 'bg-blue-500/10 text-blue-400 border-blue-500/20'
      case 'generated': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
      case 'draft': return 'bg-slate-500/10 text-slate-400 border-slate-500/20'
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20'
    }
  }

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-white">Dashboard</h2>
            <p className="text-slate-400 mt-1">Monitor your outbound sales performance</p>
          </div>
          <Button
            size="lg"
            className="bg-blue-600 hover:bg-blue-700 text-white"
            onClick={() => navigate('/campaign/new')}
          >
            <Plus className="w-5 h-5 mr-2" />
            New Campaign
          </Button>
        </div>

        {/* Metrics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-400">Total Sent</CardTitle>
                <Mail className="w-4 h-4 text-blue-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{totalSent}</div>
              <p className="text-xs text-slate-500 mt-1">emails delivered</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-400">Response Rate</CardTitle>
                <TrendingUp className="w-4 h-4 text-green-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{avgResponseRate.toFixed(1)}%</div>
              <p className="text-xs text-slate-500 mt-1">average across campaigns</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-400">Meetings Booked</CardTitle>
                <Calendar className="w-4 h-4 text-purple-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{meetingsBooked}</div>
              <p className="text-xs text-slate-500 mt-1">interested prospects</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-slate-400">Pending Follow-ups</CardTitle>
                <MessageSquare className="w-4 h-4 text-yellow-500" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white">{pendingFollowups}</div>
              <p className="text-xs text-slate-500 mt-1">require attention</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Campaigns */}
          <div className="lg:col-span-2">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Active Campaigns</CardTitle>
                <CardDescription className="text-slate-400">Manage your outbound campaigns</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {campaigns.map((campaign) => (
                    <div
                      key={campaign.id}
                      className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors cursor-pointer"
                      onClick={() => navigate(`/campaign/review/${campaign.id}`)}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h4 className="font-semibold text-white">{campaign.name}</h4>
                          <Badge variant="outline" className={getStatusColor(campaign.status)}>
                            {campaign.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-slate-400">{campaign.description}</p>
                        <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                          <span>{campaign.sent_count || 0} sent</span>
                          <span>{campaign.response_rate?.toFixed(1) || 0}% response rate</span>
                          <span>{new Date(campaign.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </div>
                  ))}

                  {campaigns.length === 0 && (
                    <div className="text-center py-12">
                      <Users className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                      <p className="text-slate-400">No campaigns yet</p>
                      <Button
                        variant="outline"
                        className="mt-4 border-slate-700 text-slate-300 hover:bg-slate-800"
                        onClick={() => navigate('/campaign/new')}
                      >
                        Create Your First Campaign
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Responses */}
          <div>
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Recent Responses</CardTitle>
                <CardDescription className="text-slate-400">Latest prospect replies</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px] pr-4">
                  <div className="space-y-3">
                    {responses.map((response) => (
                      <div
                        key={response.id}
                        className="p-3 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors cursor-pointer"
                        onClick={() => navigate('/inbox')}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <span className="font-medium text-white text-sm">{response.prospect_name}</span>
                          <Badge variant="outline" className={`${getIntentColor(response.intent)} text-xs`}>
                            {response.intent}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-2 mb-2">{response.body}</p>
                        <span className="text-xs text-slate-500">
                          {new Date(response.received_at).toLocaleString()}
                        </span>
                      </div>
                    ))}

                    {responses.length === 0 && (
                      <div className="text-center py-8">
                        <Mail className="w-8 h-8 text-slate-600 mx-auto mb-3" />
                        <p className="text-sm text-slate-400">No responses yet</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

// ============================================================================
// 2. CAMPAIGN BUILDER
// ============================================================================
function CampaignBuilder() {
  const navigate = useNavigate()
  const [campaignName, setCampaignName] = useState('')
  const [campaignDescription, setCampaignDescription] = useState('')
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [generatedCampaign, setGeneratedCampaign] = useState<CampaignOrchestratorResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type === 'text/csv') {
      setCsvFile(file)
      parseCSV(file)
    }
  }

  const parseCSV = async (file: File) => {
    const text = await file.text()
    const lines = text.split('\n').filter(line => line.trim())
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase())

    const parsed: Prospect[] = []
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim())
      const nameIdx = headers.findIndex(h => h.includes('name'))
      const emailIdx = headers.findIndex(h => h.includes('email'))
      const companyIdx = headers.findIndex(h => h.includes('company'))

      if (nameIdx >= 0 && emailIdx >= 0 && companyIdx >= 0) {
        parsed.push({
          name: values[nameIdx] || '',
          email: values[emailIdx] || '',
          company: values[companyIdx] || ''
        })
      }
    }
    setProspects(parsed)
  }

  const generateCampaign = async () => {
    if (!campaignName || prospects.length === 0) {
      setError('Please provide campaign name and upload prospects CSV')
      return
    }

    setLoading(true)
    setError(null)
    setProgress(0)

    // Simulate progress
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval)
          return 90
        }
        return prev + 10
      })
    }, 500)

    try {
      const message = `Generate campaign: ${campaignName}. Description: ${campaignDescription}. Process ${prospects.length} prospects: ${JSON.stringify(prospects.slice(0, 3))}`

      const result = await callAIAgent(message, AGENT_IDS.CAMPAIGN_ORCHESTRATOR)

      clearInterval(progressInterval)
      setProgress(100)

      if (result.success && result.response.status === 'success') {
        setGeneratedCampaign(result.response.result)
      } else {
        setError(result.response.message || 'Campaign generation failed')
      }
    } catch (err) {
      clearInterval(progressInterval)
      setError('Network error during campaign generation')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-white">New Campaign</h2>
            <p className="text-slate-400 mt-1">Upload prospects and generate personalized emails</p>
          </div>
          <Button
            variant="outline"
            className="border-slate-700 text-slate-300 hover:bg-slate-800"
            onClick={() => navigate('/')}
          >
            <X className="w-4 h-4 mr-2" />
            Cancel
          </Button>
        </div>

        {!generatedCampaign ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Campaign Settings */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Campaign Settings</CardTitle>
                <CardDescription className="text-slate-400">Configure your campaign details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name" className="text-slate-300">Campaign Name</Label>
                  <Input
                    id="name"
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="e.g., Enterprise SaaS Q1 Outreach"
                    className="bg-slate-800 border-slate-700 text-white mt-2"
                  />
                </div>

                <div>
                  <Label htmlFor="description" className="text-slate-300">Description</Label>
                  <Textarea
                    id="description"
                    value={campaignDescription}
                    onChange={(e) => setCampaignDescription(e.target.value)}
                    placeholder="Describe your target audience and campaign goals..."
                    className="bg-slate-800 border-slate-700 text-white mt-2"
                    rows={4}
                  />
                </div>

                <div>
                  <Label htmlFor="csv" className="text-slate-300">Upload Prospects CSV</Label>
                  <div className="mt-2 border-2 border-dashed border-slate-700 rounded-lg p-8 text-center hover:border-slate-600 transition-colors">
                    <Upload className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                    <p className="text-sm text-slate-400 mb-2">Drop your CSV file here or click to browse</p>
                    <p className="text-xs text-slate-500 mb-4">Required columns: name, email, company</p>
                    <Input
                      id="csv"
                      type="file"
                      accept=".csv"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-slate-700 text-slate-300 hover:bg-slate-800"
                      onClick={() => document.getElementById('csv')?.click()}
                    >
                      Select File
                    </Button>
                  </div>
                  {csvFile && (
                    <div className="mt-2 flex items-center gap-2 text-sm text-slate-400">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      {csvFile.name} ({prospects.length} prospects)
                    </div>
                  )}
                </div>

                {error && (
                  <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                    <AlertCircle className="w-4 h-4 text-red-400" />
                    <p className="text-sm text-red-400">{error}</p>
                  </div>
                )}

                <Button
                  onClick={generateCampaign}
                  disabled={loading || !campaignName || prospects.length === 0}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  size="lg"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Generating Campaign...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5 mr-2" />
                      Generate Campaign
                    </>
                  )}
                </Button>

                {loading && (
                  <div className="space-y-2">
                    <Progress value={progress} className="bg-slate-800" />
                    <p className="text-xs text-slate-400 text-center">
                      {progress < 30 && 'Researching prospects...'}
                      {progress >= 30 && progress < 60 && 'Personalizing emails...'}
                      {progress >= 60 && progress < 90 && 'Finalizing campaign...'}
                      {progress >= 90 && 'Almost done...'}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Prospect Preview */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Prospect Preview</CardTitle>
                <CardDescription className="text-slate-400">
                  {prospects.length} prospects loaded
                </CardDescription>
              </CardHeader>
              <CardContent>
                {prospects.length > 0 ? (
                  <ScrollArea className="h-[500px]">
                    <div className="space-y-2">
                      {prospects.map((prospect, idx) => (
                        <div key={idx} className="p-3 bg-slate-800/50 rounded-lg border border-slate-700">
                          <p className="font-medium text-white text-sm">{prospect.name}</p>
                          <p className="text-xs text-slate-400">{prospect.company}</p>
                          <p className="text-xs text-slate-500 mt-1">{prospect.email}</p>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                ) : (
                  <div className="text-center py-16">
                    <Users className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400">Upload a CSV to preview prospects</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          // Campaign Generated - Preview
          <div className="space-y-6">
            <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-400" />
              <div>
                <p className="font-semibold text-green-400">Campaign Generated Successfully!</p>
                <p className="text-sm text-slate-400">{generatedCampaign.summary}</p>
              </div>
            </div>

            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Campaign Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-slate-800/50 rounded-lg">
                    <p className="text-sm text-slate-400">Campaign ID</p>
                    <p className="font-mono text-white mt-1">{generatedCampaign.campaign_id}</p>
                  </div>
                  <div className="p-4 bg-slate-800/50 rounded-lg">
                    <p className="text-sm text-slate-400">Prospects Processed</p>
                    <p className="text-2xl font-bold text-white mt-1">{generatedCampaign.prospects_processed}</p>
                  </div>
                  <div className="p-4 bg-slate-800/50 rounded-lg">
                    <p className="text-sm text-slate-400">Status</p>
                    <Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/20 mt-1">
                      {generatedCampaign.status}
                    </Badge>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button
                    onClick={() => navigate(`/campaign/review/${generatedCampaign.campaign_id}`)}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Review Campaign
                  </Button>
                  <Button
                    onClick={() => {
                      setGeneratedCampaign(null)
                      setCampaignName('')
                      setCampaignDescription('')
                      setProspects([])
                      setCsvFile(null)
                    }}
                    variant="outline"
                    className="border-slate-700 text-slate-300 hover:bg-slate-800"
                  >
                    Create Another
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  )
}

// ============================================================================
// 3. CAMPAIGN REVIEW
// ============================================================================
function CampaignReview() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [selectedProspect, setSelectedProspect] = useState<number>(0)
  const [sending, setSending] = useState(false)
  const [sendResult, setSendResult] = useState<EmailSenderResult | null>(null)

  // Mock enriched prospects with personalized emails
  const mockEnrichedProspects: EnrichedProspect[] = [
    {
      prospect_name: 'Jane Doe',
      company: 'Example Corp',
      email: 'jane.doe@example.com',
      research: {
        prospect_name: 'Jane Doe',
        company: 'Example Corp',
        linkedin_activity: [
          'Posted about recent product launch',
          'Shared an article on industry trends',
          'Celebrated 10th work anniversary at Example Corp'
        ],
        twitter_presence: [
          'Tweeted about the importance of sustainable practices in manufacturing'
        ],
        company_news: [
          'Example Corp secured $5 million in funding',
          'Launch of a new AI-based product line'
        ],
        recent_achievements: [
          'Recognized as a top leader in her field by Industry Magazine',
          'Speaker at the Tech Insights Conference 2023'
        ],
        pain_points: [
          'Struggling with integrating new technologies into legacy systems',
          'Need for better data analytics tools'
        ],
        tech_stack: [
          'Uses Salesforce for CRM',
          'Recently adopted Azure for cloud services'
        ],
        research_summary: 'Jane Doe is an established professional at Example Corp with a strong presence in LinkedIn and Twitter, actively engaging in industry discussions and showcasing thought leadership.',
        personalization_hooks: [
          'Mention her recent speaking engagement to connect on shared industry insights',
          'Discuss potential solutions for her company\'s challenges with data analytics'
        ]
      },
      personalized_email: {
        subject_lines: [
          'Loved your post on AI in retail—quick idea',
          'Congrats on your new store launch—streamline ops?',
          'Saw your sustainability update—can help accelerate impact'
        ],
        email_body: 'Hi Jane,\n\nI enjoyed your recent LinkedIn post on AI enhancing customer experience at Example Corp. We\'ve helped brands like RetailPro cut checkout times by 30%—could we explore if this fits your workflow? Open to a quick 10-min chat this week?\n\nBest,\n[Your Name]',
        opening_hook: 'I enjoyed your recent LinkedIn post on AI enhancing customer experience at Example Corp.',
        value_proposition: 'We\'ve helped brands like RetailPro cut checkout times by 30%, streamlining in-store experiences while addressing the operational bottlenecks you mentioned.',
        cta: 'Open to a quick 10-min chat this week?',
        personalization_elements: [
          'Recent LinkedIn post on AI in customer experience',
          'Reference to specific operational pain points',
          'Industry-relevant social proof (RetailPro)'
        ],
        email_variants: [
          {
            variant_name: 'Efficiency Focus',
            subject: 'Loved your post on AI in retail—quick idea',
            body: 'Hi Jane,\n\nYour latest post on AI and in-store tech was insightful. We\'ve recently supported RetailPro to speed up their checkout by 30%. Would love to share a quick idea—do you have 10 minutes this week?\n\nBest,\n[Your Name]'
          }
        ]
      }
    }
  ]

  const [prospects] = useState<EnrichedProspect[]>(mockEnrichedProspects)
  const selectedData = prospects[selectedProspect]

  const sendCampaign = async () => {
    setSending(true)
    try {
      const message = `Send campaign ${id} to ${prospects.length} prospects`
      const result = await callAIAgent(message, AGENT_IDS.EMAIL_SENDER)

      if (result.success && result.response.result) {
        setSendResult(result.response.result)
      }
    } catch (err) {
      console.error('Send failed:', err)
    } finally {
      setSending(false)
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-white">Campaign Review</h2>
            <p className="text-slate-400 mt-1">Review and approve personalized emails</p>
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="border-slate-700 text-slate-300 hover:bg-slate-800"
              onClick={() => navigate('/')}
            >
              Back to Dashboard
            </Button>
            <Button
              onClick={sendCampaign}
              disabled={sending}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {sending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Send Campaign
                </>
              )}
            </Button>
          </div>
        </div>

        {sendResult && (
          <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
            <p className="text-green-400 font-semibold mb-2">Campaign Sent!</p>
            <p className="text-sm text-slate-400">{sendResult.batch_summary}</p>
            <div className="flex gap-4 mt-3 text-sm">
              <span className="text-slate-300">Sent: {sendResult.emails_sent}</span>
              <span className="text-slate-300">Failed: {sendResult.emails_failed}</span>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Prospect List */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Prospects ({prospects.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px] pr-4">
                <div className="space-y-2">
                  {prospects.map((prospect, idx) => (
                    <div
                      key={idx}
                      onClick={() => setSelectedProspect(idx)}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedProspect === idx
                          ? 'bg-blue-600/20 border-blue-500/50'
                          : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                      }`}
                    >
                      <p className="font-medium text-white text-sm">{prospect.prospect_name}</p>
                      <p className="text-xs text-slate-400">{prospect.company}</p>
                      <p className="text-xs text-slate-500 mt-1">{prospect.email}</p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Email Preview & Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Email Preview */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-white">Email Preview</CardTitle>
                  <Button size="sm" variant="outline" className="border-slate-700 text-slate-300">
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-slate-400 text-xs">Subject Line</Label>
                  <div className="mt-2 p-3 bg-slate-800 rounded-lg border border-slate-700">
                    <p className="text-white">{selectedData.personalized_email.subject_lines[0]}</p>
                  </div>
                </div>

                <div>
                  <Label className="text-slate-400 text-xs">Email Body</Label>
                  <div className="mt-2 p-4 bg-slate-800 rounded-lg border border-slate-700">
                    <pre className="text-sm text-white whitespace-pre-wrap font-sans">
                      {selectedData.personalized_email.email_body}
                    </pre>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-slate-400 text-xs">Opening Hook</Label>
                    <p className="text-sm text-slate-300 mt-2">{selectedData.personalized_email.opening_hook}</p>
                  </div>
                  <div>
                    <Label className="text-slate-400 text-xs">CTA</Label>
                    <p className="text-sm text-slate-300 mt-2">{selectedData.personalized_email.cta}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Research Insights */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-white">Research Insights</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="summary" className="w-full">
                  <TabsList className="grid grid-cols-4 bg-slate-800">
                    <TabsTrigger value="summary" className="text-slate-300 data-[state=active]:bg-slate-700">Summary</TabsTrigger>
                    <TabsTrigger value="activity" className="text-slate-300 data-[state=active]:bg-slate-700">Activity</TabsTrigger>
                    <TabsTrigger value="pain" className="text-slate-300 data-[state=active]:bg-slate-700">Pain Points</TabsTrigger>
                    <TabsTrigger value="hooks" className="text-slate-300 data-[state=active]:bg-slate-700">Hooks</TabsTrigger>
                  </TabsList>

                  <TabsContent value="summary" className="mt-4">
                    <p className="text-sm text-slate-300">{selectedData.research.research_summary}</p>
                    <div className="mt-4 space-y-2">
                      <p className="text-xs font-semibold text-slate-400">Company News</p>
                      {selectedData.research.company_news.map((news, idx) => (
                        <div key={idx} className="flex gap-2 text-sm text-slate-400">
                          <span>•</span>
                          <span>{news}</span>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="activity" className="mt-4 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-slate-400 mb-2">LinkedIn Activity</p>
                      {selectedData.research.linkedin_activity.map((activity, idx) => (
                        <div key={idx} className="flex gap-2 text-sm text-slate-300 mb-2">
                          <span className="text-blue-500">•</span>
                          <span>{activity}</span>
                        </div>
                      ))}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-400 mb-2">Recent Achievements</p>
                      {selectedData.research.recent_achievements.map((achievement, idx) => (
                        <div key={idx} className="flex gap-2 text-sm text-slate-300 mb-2">
                          <span className="text-green-500">•</span>
                          <span>{achievement}</span>
                        </div>
                      ))}
                    </div>
                  </TabsContent>

                  <TabsContent value="pain" className="mt-4 space-y-3">
                    {selectedData.research.pain_points.map((pain, idx) => (
                      <div key={idx} className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                        <p className="text-sm text-red-300">{pain}</p>
                      </div>
                    ))}
                    <div className="mt-4">
                      <p className="text-xs font-semibold text-slate-400 mb-2">Tech Stack</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedData.research.tech_stack.map((tech, idx) => (
                          <Badge key={idx} variant="outline" className="bg-slate-800 text-slate-300 border-slate-700">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="hooks" className="mt-4 space-y-2">
                    {selectedData.research.personalization_hooks.map((hook, idx) => (
                      <div key={idx} className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                        <p className="text-sm text-blue-300">{hook}</p>
                      </div>
                    ))}
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

// ============================================================================
// 4. INBOX
// ============================================================================
function InboxPage() {
  const [responses] = useState<MockResponse[]>(MOCK_RESPONSES)
  const [selectedResponse, setSelectedResponse] = useState<number>(0)
  const [processing, setProcessing] = useState(false)
  const [filter, setFilter] = useState<string>('all')

  const selected = responses[selectedResponse]

  const getIntentColor = (intent: string) => {
    switch (intent) {
      case 'interested': return 'bg-green-500/10 text-green-400 border-green-500/20'
      case 'question': return 'bg-blue-500/10 text-blue-400 border-blue-500/20'
      case 'objection': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
      case 'not_interested': return 'bg-red-500/10 text-red-400 border-red-500/20'
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20'
    }
  }

  const processResponses = async () => {
    setProcessing(true)
    try {
      const message = 'Process recent email responses and classify intent'
      await callAIAgent(message, AGENT_IDS.RESPONSE_HANDLER)
    } catch (err) {
      console.error('Processing failed:', err)
    } finally {
      setProcessing(false)
    }
  }

  const filteredResponses = filter === 'all'
    ? responses
    : responses.filter(r => r.intent === filter)

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold text-white">Inbox</h2>
            <p className="text-slate-400 mt-1">Manage prospect responses</p>
          </div>
          <Button
            onClick={processResponses}
            disabled={processing}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Process Responses
              </>
            )}
          </Button>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: 'Interested', count: responses.filter(r => r.intent === 'interested').length, color: 'text-green-400' },
            { label: 'Questions', count: responses.filter(r => r.intent === 'question').length, color: 'text-blue-400' },
            { label: 'Objections', count: responses.filter(r => r.intent === 'objection').length, color: 'text-yellow-400' },
            { label: 'Not Interested', count: responses.filter(r => r.intent === 'not_interested').length, color: 'text-red-400' }
          ].map((stat, idx) => (
            <Card key={idx} className="bg-slate-900 border-slate-800">
              <CardContent className="pt-6">
                <p className="text-sm text-slate-400">{stat.label}</p>
                <p className={`text-3xl font-bold ${stat.color} mt-1`}>{stat.count}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Response List */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <div className="flex items-center justify-between mb-4">
                <CardTitle className="text-white">Responses ({filteredResponses.length})</CardTitle>
                <Button size="sm" variant="outline" className="border-slate-700 text-slate-300">
                  <Filter className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Badge
                  variant="outline"
                  className={`cursor-pointer ${filter === 'all' ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-800 text-slate-400 border-slate-700'}`}
                  onClick={() => setFilter('all')}
                >
                  All
                </Badge>
                {['interested', 'question', 'objection', 'not_interested'].map(intent => (
                  <Badge
                    key={intent}
                    variant="outline"
                    className={`cursor-pointer ${filter === intent ? getIntentColor(intent) : 'bg-slate-800 text-slate-400 border-slate-700'}`}
                    onClick={() => setFilter(intent)}
                  >
                    {intent.replace('_', ' ')}
                  </Badge>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[600px] pr-4">
                <div className="space-y-2">
                  {filteredResponses.map((response, idx) => (
                    <div
                      key={response.id}
                      onClick={() => setSelectedResponse(idx)}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedResponse === idx
                          ? 'bg-blue-600/20 border-blue-500/50'
                          : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <p className="font-medium text-white text-sm">{response.prospect_name}</p>
                        <Badge variant="outline" className={`${getIntentColor(response.intent)} text-xs`}>
                          {response.intent}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2 mb-2">{response.subject}</p>
                      <p className="text-xs text-slate-500">
                        {new Date(response.received_at).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Response Detail */}
          <div className="lg:col-span-2 space-y-6">
            {/* Original Email */}
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-white">{selected.prospect_name}</CardTitle>
                    <p className="text-sm text-slate-400 mt-1">{selected.email}</p>
                  </div>
                  <Badge variant="outline" className={getIntentColor(selected.intent)}>
                    {selected.intent}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-slate-400 text-xs">Subject</Label>
                  <p className="text-white mt-2">{selected.subject}</p>
                </div>
                <Separator className="bg-slate-800" />
                <div>
                  <Label className="text-slate-400 text-xs">Message</Label>
                  <p className="text-slate-300 mt-2 whitespace-pre-wrap">{selected.body}</p>
                </div>
                <div className="flex gap-2 pt-2">
                  <span className="text-xs text-slate-500">
                    Received: {new Date(selected.received_at).toLocaleString()}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Draft Reply */}
            {selected.draft_reply && (
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-white">Suggested Reply</CardTitle>
                  <CardDescription className="text-slate-400">AI-generated follow-up</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-slate-800 rounded-lg border border-slate-700">
                    <pre className="text-sm text-slate-300 whitespace-pre-wrap font-sans">
                      {selected.draft_reply}
                    </pre>
                  </div>
                  <div className="flex gap-3">
                    <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white">
                      <Send className="w-4 h-4 mr-2" />
                      Send Follow-up
                    </Button>
                    <Button variant="outline" className="border-slate-700 text-slate-300 hover:bg-slate-800">
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* No Draft Available */}
            {!selected.draft_reply && (
              <Card className="bg-slate-900 border-slate-800">
                <CardContent className="pt-6">
                  <div className="text-center py-8">
                    <MessageSquare className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                    <p className="text-slate-400 mb-4">No automated reply available for this response type</p>
                    <Button variant="outline" className="border-slate-700 text-slate-300 hover:bg-slate-800">
                      <Edit className="w-4 h-4 mr-2" />
                      Compose Manual Reply
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

// ============================================================================
// 5. SETTINGS
// ============================================================================
function SettingsPage() {
  const [emailSignature, setEmailSignature] = useState('[Your Name]\n[Your Title]\n[Company]\n[Email] | [Phone]')
  const [dailyLimit, setDailyLimit] = useState(50)
  const [autoFollowup, setAutoFollowup] = useState(true)

  return (
    <AppLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h2 className="text-3xl font-bold text-white">Settings</h2>
          <p className="text-slate-400 mt-1">Configure your sales automation platform</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Integrations */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Integrations</CardTitle>
              <CardDescription className="text-slate-400">Connected services</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center">
                    <Mail className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-white">Gmail</p>
                    <p className="text-xs text-slate-400">Email sending & receiving</p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/20">
                  Connected
                </Badge>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-white">Calendly</p>
                    <p className="text-xs text-slate-400">Meeting scheduling</p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/20">
                  Connected
                </Badge>
              </div>

              <p className="text-xs text-slate-500 pt-2">
                Integrations are managed automatically by AI agents. OAuth connections are handled securely.
              </p>
            </CardContent>
          </Card>

          {/* Email Settings */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Email Settings</CardTitle>
              <CardDescription className="text-slate-400">Configure email preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="signature" className="text-slate-300">Email Signature</Label>
                <Textarea
                  id="signature"
                  value={emailSignature}
                  onChange={(e) => setEmailSignature(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-white mt-2 font-mono text-sm"
                  rows={6}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label htmlFor="limit" className="text-slate-300">Daily Sending Limit</Label>
                  <span className="text-sm text-slate-400">{dailyLimit} emails/day</span>
                </div>
                <Input
                  id="limit"
                  type="range"
                  min="10"
                  max="200"
                  step="10"
                  value={dailyLimit}
                  onChange={(e) => setDailyLimit(Number(e.target.value))}
                  className="bg-slate-800 border-slate-700"
                />
              </div>

              <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                Save Email Settings
              </Button>
            </CardContent>
          </Card>

          {/* Response Handling */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Response Handling</CardTitle>
              <CardDescription className="text-slate-400">Configure automated responses</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div>
                  <p className="font-medium text-white">Auto Follow-up</p>
                  <p className="text-xs text-slate-400 mt-1">Automatically send follow-ups to interested prospects</p>
                </div>
                <Switch
                  checked={autoFollowup}
                  onCheckedChange={setAutoFollowup}
                />
              </div>

              <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <p className="font-medium text-white mb-3">Intent Classification</p>
                <div className="space-y-2">
                  {[
                    { label: 'Interested', color: 'text-green-400', action: 'Send Calendly link + follow-up' },
                    { label: 'Questions', color: 'text-blue-400', action: 'Draft detailed response' },
                    { label: 'Objections', color: 'text-yellow-400', action: 'Address concerns, offer value' },
                    { label: 'Not Interested', color: 'text-red-400', action: 'Archive, no follow-up' }
                  ].map((intent, idx) => (
                    <div key={idx} className="flex items-center justify-between text-sm">
                      <span className={intent.color}>{intent.label}</span>
                      <span className="text-slate-500 text-xs">{intent.action}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Account Info */}
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Account Information</CardTitle>
              <CardDescription className="text-slate-400">Platform usage and limits</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-400">Emails sent this month</span>
                  <span className="font-semibold text-white">147 / 1,000</span>
                </div>
                <Progress value={14.7} className="bg-slate-700" />
              </div>

              <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-slate-400">AI research credits</span>
                  <span className="font-semibold text-white">823 / 1,000</span>
                </div>
                <Progress value={82.3} className="bg-slate-700" />
              </div>

              <Button variant="outline" className="w-full border-slate-700 text-slate-300 hover:bg-slate-800">
                Upgrade Plan
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}

// ============================================================================
// Main Router
// ============================================================================
export default function Home() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/campaign/new" element={<CampaignBuilder />} />
      <Route path="/campaign/review/:id" element={<CampaignReview />} />
      <Route path="/inbox" element={<InboxPage />} />
      <Route path="/settings" element={<SettingsPage />} />
    </Routes>
  )
}
