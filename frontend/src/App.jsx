import { useState, useEffect } from 'react'
import { 
  Wallet, 
  PlusCircle, 
  BarChart3, 
  Clock, 
  Send, 
  Loader2, 
  Check,
  Trash2,
  TrendingUp,
  Calendar,
  IndianRupee,
  Sparkles,
  ChevronRight,
  X
} from 'lucide-react'

// API Base URL
const API_URL = '/api'

// API Functions
const api = {
  async parse(text) {
    const res = await fetch(`${API_URL}/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    })
    if (!res.ok) throw new Error('Failed to parse')
    return res.json()
  },
  
  async save(expenses) {
    const res = await fetch(`${API_URL}/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expenses })
    })
    if (!res.ok) throw new Error('Failed to save')
    return res.json()
  },
  
  async getToday() {
    const res = await fetch(`${API_URL}/today`)
    return res.json()
  },
  
  async getStats() {
    const res = await fetch(`${API_URL}/stats`)
    return res.json()
  },

  async getAllExpenses() {
    const res = await fetch(`${API_URL}/expenses`)
    return res.json()
  }
}

// Components
function Button({ children, onClick, variant = 'primary', disabled, className = '', icon: Icon }) {
  const variants = {
    primary: 'bg-primary-500 hover:bg-primary-600 text-white',
    secondary: 'bg-dark-700 hover:bg-dark-600 text-white',
    ghost: 'bg-transparent hover:bg-dark-800 text-dark-300',
    danger: 'bg-red-500/10 hover:bg-red-500/20 text-red-400',
  }
  
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-medium
        transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]} ${className}
      `}
    >
      {Icon && <Icon className="w-5 h-5" />}
      {children}
    </button>
  )
}

function Card({ children, className = '' }) {
  return (
    <div className={`bg-dark-800/50 backdrop-blur-lg border border-dark-700/50 rounded-2xl ${className}`}>
      {children}
    </div>
  )
}

function ExpenseInput({ onSubmit, loading }) {
  const [text, setText] = useState('')
  
  const handleSubmit = () => {
    if (text.trim() && !loading) {
      onSubmit(text)
    }
  }
  
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-5 h-5 text-primary-400" />
        <span className="text-sm font-medium text-dark-300">AI-Powered Entry</span>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type naturally... e.g., '500 for lunch, 200 for tea, paid 1500 to electrician'"
        className="w-full bg-dark-900/50 border border-dark-700 rounded-xl p-4 text-white placeholder-dark-500 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500/50 focus:border-primary-500/50 transition-all"
        rows={3}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSubmit()
          }
        }}
      />
      <Button 
        onClick={handleSubmit} 
        disabled={!text.trim() || loading}
        className="w-full mt-3"
        icon={loading ? Loader2 : Send}
      >
        {loading ? 'Analyzing...' : 'Analyze with AI'}
      </Button>
    </Card>
  )
}

function ParsedExpenses({ expenses, onSave, onCancel, saving }) {
  if (!expenses?.length) return null
  
  const total = expenses.reduce((sum, e) => sum + e.Amount, 0)
  
  return (
    <Card className="p-4 animate-fadeIn">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">Parsed Expenses</h3>
        <button onClick={onCancel} className="p-2 hover:bg-dark-700 rounded-lg transition-colors">
          <X className="w-5 h-5 text-dark-400" />
        </button>
      </div>
      
      <div className="space-y-2 mb-4">
        {expenses.map((expense, i) => (
          <div 
            key={i} 
            className="flex items-center justify-between p-3 bg-dark-900/50 rounded-xl"
          >
            <div className="flex-1">
              <p className="font-medium">{expense.Item}</p>
              <p className="text-sm text-dark-400">{expense.Category}</p>
            </div>
            <div className="flex items-center text-primary-400 font-semibold">
              <IndianRupee className="w-4 h-4" />
              {expense.Amount.toLocaleString()}
            </div>
          </div>
        ))}
      </div>
      
      <div className="flex items-center justify-between p-3 bg-primary-500/10 rounded-xl mb-4">
        <span className="font-medium text-primary-400">Total</span>
        <div className="flex items-center text-primary-400 font-bold text-lg">
          <IndianRupee className="w-5 h-5" />
          {total.toLocaleString()}
        </div>
      </div>
      
      <Button 
        onClick={onSave} 
        disabled={saving}
        className="w-full"
        icon={saving ? Loader2 : Check}
      >
        {saving ? 'Saving...' : 'Confirm & Save'}
      </Button>
    </Card>
  )
}

function TodaySummary({ data, loading }) {
  if (loading) {
    return (
      <Card className="p-4">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
        </div>
      </Card>
    )
  }
  
  if (!data?.expenses?.length) {
    return (
      <Card className="p-6 text-center">
        <Clock className="w-10 h-10 text-dark-600 mx-auto mb-3" />
        <p className="text-dark-400">No expenses logged today</p>
        <p className="text-sm text-dark-500 mt-1">Start by adding your first expense above</p>
      </Card>
    )
  }
  
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Clock className="w-5 h-5 text-primary-400" />
          Today's Expenses
        </h3>
        <div className="flex items-center text-primary-400 font-bold">
          <IndianRupee className="w-4 h-4" />
          {data.total?.toLocaleString() || 0}
        </div>
      </div>
      
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {data.expenses.map((expense, i) => (
          <div 
            key={i}
            className="flex items-center justify-between p-3 bg-dark-900/30 rounded-xl"
          >
            <div>
              <p className="font-medium text-sm">{expense.Item}</p>
              <p className="text-xs text-dark-500">{expense.Category} • {expense.Log_Time}</p>
            </div>
            <div className="flex items-center text-dark-300 font-medium">
              <IndianRupee className="w-3 h-3" />
              {expense.Amount?.toLocaleString()}
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

function StatsCard({ stats }) {
  const currentMonth = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary-400" />
          {currentMonth}
        </h3>
      </div>
      
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-dark-900/50 rounded-xl p-4">
          <p className="text-xs text-dark-400 mb-1">Total Spent</p>
          <div className="flex items-center text-xl font-bold text-white">
            <IndianRupee className="w-5 h-5" />
            {stats.total?.toLocaleString() || 0}
          </div>
        </div>
        <div className="bg-dark-900/50 rounded-xl p-4">
          <p className="text-xs text-dark-400 mb-1">Transactions</p>
          <p className="text-xl font-bold text-white">{stats.count || 0}</p>
        </div>
      </div>
      
      {stats.by_category && Object.keys(stats.by_category).length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-dark-400 font-medium">By Category</p>
          {Object.entries(stats.by_category)
            .sort(([,a], [,b]) => b - a)
            .map(([category, amount]) => (
              <div key={category} className="flex items-center justify-between">
                <span className="text-sm text-dark-300">{category}</span>
                <div className="flex items-center text-sm font-medium">
                  <IndianRupee className="w-3 h-3" />
                  {amount.toLocaleString()}
                </div>
              </div>
            ))
          }
        </div>
      )}
    </Card>
  )
}

function BottomNav({ activeTab, setActiveTab }) {
  const tabs = [
    { id: 'home', icon: Wallet, label: 'Home' },
    { id: 'add', icon: PlusCircle, label: 'Add' },
    { id: 'stats', icon: BarChart3, label: 'Stats' },
  ]
  
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-dark-900/90 backdrop-blur-lg border-t border-dark-800 safe-bottom">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {tabs.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`
              flex flex-col items-center py-3 px-6 transition-colors
              ${activeTab === id ? 'text-primary-400' : 'text-dark-500'}
            `}
          >
            <Icon className={`w-6 h-6 ${id === 'add' ? 'w-7 h-7' : ''}`} />
            <span className="text-xs mt-1 font-medium">{label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}

// Main App
export default function App() {
  const [activeTab, setActiveTab] = useState('home')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [parsedExpenses, setParsedExpenses] = useState(null)
  const [todayData, setTodayData] = useState({ expenses: [], total: 0 })
  const [stats, setStats] = useState({})
  const [dataLoading, setDataLoading] = useState(true)
  const [toast, setToast] = useState(null)

  // Load data
  const loadData = async () => {
    try {
      const [today, statsData] = await Promise.all([
        api.getToday(),
        api.getStats()
      ])
      setTodayData(today)
      setStats(statsData)
    } catch (err) {
      console.error('Failed to load data:', err)
    } finally {
      setDataLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const handleParse = async (text) => {
    setLoading(true)
    try {
      const result = await api.parse(text)
      setParsedExpenses(result.expenses)
      setActiveTab('add')
    } catch (err) {
      showToast('Failed to analyze. Is Ollama running?', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!parsedExpenses?.length) return
    setSaving(true)
    try {
      await api.save(parsedExpenses)
      setParsedExpenses(null)
      showToast('Expenses saved successfully!')
      loadData()
      setActiveTab('home')
    } catch (err) {
      showToast('Failed to save', 'error')
    } finally {
      setSaving(false)
    }
  }

  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    month: 'short', 
    day: 'numeric' 
  })

  return (
    <div className="min-h-screen bg-dark-950 pb-24">
      {/* Toast */}
      {toast && (
        <div className={`
          fixed top-4 left-4 right-4 z-50 p-4 rounded-xl text-center font-medium animate-fadeIn
          ${toast.type === 'error' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-primary-500/20 text-primary-400 border border-primary-500/30'}
        `}>
          {toast.message}
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 bg-dark-950/80 backdrop-blur-lg border-b border-dark-800/50 safe-top">
        <div className="max-w-md mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                <Wallet className="w-6 h-6 text-primary-400" />
                Daybook
              </h1>
              <p className="text-sm text-dark-400">{today}</p>
            </div>
            <div className="flex items-center gap-2 bg-primary-500/10 px-3 py-1.5 rounded-full">
              <TrendingUp className="w-4 h-4 text-primary-400" />
              <span className="text-sm font-medium text-primary-400">
                ₹{todayData.total?.toLocaleString() || 0}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-md mx-auto px-4 py-4 space-y-4">
        {activeTab === 'home' && (
          <>
            <ExpenseInput onSubmit={handleParse} loading={loading} />
            {parsedExpenses && (
              <ParsedExpenses 
                expenses={parsedExpenses} 
                onSave={handleSave}
                onCancel={() => setParsedExpenses(null)}
                saving={saving}
              />
            )}
            <TodaySummary data={todayData} loading={dataLoading} />
          </>
        )}

        {activeTab === 'add' && (
          <>
            <ExpenseInput onSubmit={handleParse} loading={loading} />
            {parsedExpenses && (
              <ParsedExpenses 
                expenses={parsedExpenses} 
                onSave={handleSave}
                onCancel={() => setParsedExpenses(null)}
                saving={saving}
              />
            )}
          </>
        )}

        {activeTab === 'stats' && (
          <>
            <StatsCard stats={stats} />
            <TodaySummary data={todayData} loading={dataLoading} />
          </>
        )}
      </main>

      {/* Bottom Navigation */}
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  )
}
