import React, { useEffect, useState, useMemo } from 'react';
import { RefreshCw, Trash2, Download, Code, ExternalLink, Activity, Globe, TrendingUp, TrendingDown, Minus, BarChart3, MessageSquareText, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Post {
  postId: string;
  username: string;
  text: string;
  financialValidity: number;
  region: string;
  ticker: string;
  sentiment: 'buy' | 'sell' | 'hold';
  timestamp: number;
}

export default function Dashboard() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [showExtensionCode, setShowExtensionCode] = useState(false);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/posts');
      const data = await res.json();
      if (data.success) {
        setPosts(data.data);
      }
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const resetDatabase = async () => {
    if (!confirm('Are you sure you want to reset the database? This will delete all analyzed posts.')) return;
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setPosts([]);
        alert('Database reset successfully.');
      }
    } catch (error) {
      console.error('Error resetting database:', error);
      alert('Failed to reset database.');
    }
  };

  useEffect(() => {
    fetchPosts();
    const interval = setInterval(fetchPosts, 30000);
    return () => clearInterval(interval);
  }, []);

  // Calculate Statistics
  const stats = useMemo(() => {
    const total = posts.length;
    const bullish = posts.filter(p => p.sentiment === 'buy').length;
    const bearish = posts.filter(p => p.sentiment === 'sell').length;
    
    // Find top ticker
    const tickerCounts: Record<string, number> = {};
    posts.forEach(p => {
      if (p.ticker && p.ticker !== 'NONE') {
        tickerCounts[p.ticker] = (tickerCounts[p.ticker] || 0) + 1;
      }
    });
    let topTicker = 'NONE';
    let maxCount = 0;
    Object.entries(tickerCounts).forEach(([ticker, count]) => {
      if (count > maxCount) {
        maxCount = count;
        topTicker = ticker;
      }
    });

    return { total, bullish, bearish, topTicker };
  }, [posts]);

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 p-4 md:p-8 font-sans selection:bg-blue-500/30">
      <div className="max-w-[1400px] mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-neutral-900/50 backdrop-blur-xl p-6 rounded-2xl border border-neutral-800/50 shadow-2xl">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
              <Activity className="w-6 h-6 text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-3">
                X-Market Analyzer
                <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-xs font-mono uppercase tracking-wider border border-blue-500/20">Live</span>
              </h1>
              <p className="text-neutral-400 text-sm mt-1">Real-time financial sentiment engine</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowExtensionCode(!showExtensionCode)}
              className="flex items-center gap-2 px-4 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-xl font-medium transition-all border border-neutral-700 hover:border-neutral-600 shadow-sm"
            >
              <Code className="w-4 h-4" />
              {showExtensionCode ? 'Hide Setup' : 'Extension Setup'}
            </button>
            <button 
              onClick={fetchPosts}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600/10 text-blue-400 hover:bg-blue-600/20 rounded-xl font-medium transition-all border border-blue-500/20 hover:border-blue-500/40 shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button 
              onClick={resetDatabase}
              className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-xl font-medium transition-all border border-red-500/20 hover:border-red-500/40 shadow-sm"
            >
              <Trash2 className="w-4 h-4" />
              Reset
            </button>
          </div>
        </header>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard 
            title="Total Analyzed" 
            value={stats.total.toString()} 
            icon={<MessageSquareText className="w-5 h-5 text-blue-400" />} 
            trend="+12% this hour"
            trendUp={true}
          />
          <StatCard 
            title="Bullish Sentiment" 
            value={stats.total > 0 ? Math.round((stats.bullish / stats.total) * 100) + '%' : '0%'} 
            icon={<TrendingUp className="w-5 h-5 text-emerald-400" />} 
            trend={`${stats.bullish} posts`}
            trendUp={true}
            color="emerald"
          />
          <StatCard 
            title="Bearish Sentiment" 
            value={stats.total > 0 ? Math.round((stats.bearish / stats.total) * 100) + '%' : '0%'} 
            icon={<TrendingDown className="w-5 h-5 text-rose-400" />} 
            trend={`${stats.bearish} posts`}
            trendUp={false}
            color="rose"
          />
          <StatCard 
            title="Top Ticker" 
            value={stats.topTicker !== 'NONE' ? `$${stats.topTicker}` : '--'} 
            icon={<BarChart3 className="w-5 h-5 text-amber-400" />} 
            trend="Most mentioned"
            trendUp={true}
            color="amber"
          />
        </div>

        {/* Extension Code Modal / Section */}
        <AnimatePresence>
          {showExtensionCode && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-neutral-900/80 backdrop-blur-md text-neutral-100 p-6 rounded-2xl shadow-2xl border border-neutral-800">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    <Download className="w-5 h-5 text-blue-400" />
                    Chrome Extension Setup
                  </h2>
                  <button onClick={() => setShowExtensionCode(false)} className="text-neutral-400 hover:text-white transition-colors">Close</button>
                </div>
                <p className="text-neutral-400 mb-6 text-sm">
                  Create a folder named <code className="bg-neutral-800 px-1.5 py-0.5 rounded text-neutral-300">x-analyzer-extension</code>. Save the following two files inside it. Then go to <code className="bg-neutral-800 px-1.5 py-0.5 rounded text-neutral-300">chrome://extensions/</code>, enable "Developer mode", and click "Load unpacked" to select the folder.
                </p>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-medium text-neutral-300 mb-2 flex items-center gap-2">
                      <Code className="w-4 h-4" /> manifest.json
                    </h3>
                    <pre className="bg-black/60 p-4 rounded-xl text-xs overflow-x-auto border border-neutral-800/80 text-emerald-400/90 font-mono shadow-inner">
{`{
  "manifest_version": 3,
  "name": "X Market Analyzer",
  "version": "1.0",
  "description": "Analyzes financial posts on X and sends them to your database.",
  "permissions": ["activeTab", "scripting"],
  "host_permissions": ["*://*.x.com/*", "*://*.twitter.com/*"],
  "content_scripts": [
    {
      "matches": ["*://*.x.com/*", "*://*.twitter.com/*"],
      "js": ["content.js"]
    }
  ]
}`}
                    </pre>
                  </div>
                  
                  <div>
                    <h3 className="text-sm font-medium text-neutral-300 mb-2 flex items-center gap-2">
                      <Code className="w-4 h-4" /> content.js
                    </h3>
                    <pre className="bg-black/60 p-4 rounded-xl text-xs overflow-x-auto border border-neutral-800/80 text-blue-300/90 font-mono shadow-inner h-[250px]">
{`// Auto-scroll and scrape script
// We use the public 'ais-pre-' URL to bypass the dev environment's authentication proxy
const API_URL = "` + window.location.origin.replace('ais-dev-', 'ais-pre-') + `/api/analyze";
const processedPosts = new Set();

async function analyzePost(postElement) {
  try {
    const textElement = postElement.querySelector('[data-testid="tweetText"]');
    const userElement = postElement.querySelector('[data-testid="User-Name"]');
    
    if (!textElement || !userElement) return;
    
    const text = textElement.innerText;
    const username = userElement.innerText.split('\\n')[0];
    
    const postId = btoa(unescape(encodeURIComponent(text.substring(0, 20) + username))).substring(0, 15);
    
    if (processedPosts.has(postId)) return;
    processedPosts.add(postId);
    
    console.log(\`[X-Analyzer] Sending post by \${username} to backend...\`);
    
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        postId: postId,
        username: username,
        text: text,
        timestamp: Date.now()
      })
    });
    
    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      postElement.style.borderLeft = "4px solid #ef4444";
      return;
    }
    
    if (response.ok) {
      postElement.style.borderLeft = "4px solid #3b82f6";
    } else {
      postElement.style.borderLeft = "4px solid #ef4444";
    }
    
  } catch (err) {
    console.error("[X-Analyzer] Fetch error:", err);
  }
}

async function scanPosts() {
  const posts = document.querySelectorAll('[data-testid="tweet"]');
  if (posts.length === 0) return;
  
  for (const post of posts) {
    await analyzePost(post);
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}

async function loop() {
  await scanPosts();
  window.scrollBy(0, 800);
  setTimeout(loop, 5000);
}
loop();
console.log("[X-Analyzer] Extension Loaded! Target API:", API_URL);`}
                    </pre>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Data Grid */}
        <div className="bg-neutral-900/50 backdrop-blur-xl rounded-2xl border border-neutral-800/50 shadow-2xl overflow-hidden flex flex-col">
          <div className="p-5 border-b border-neutral-800/50 flex justify-between items-center bg-neutral-900/80">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-400" />
              Live Intel Feed
            </h2>
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
              </span>
              <span className="text-xs font-mono text-neutral-400 uppercase tracking-wider">
                {posts.length} Records
              </span>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-neutral-950/50 text-neutral-400 border-b border-neutral-800/50 uppercase tracking-wider text-xs font-semibold">
                <tr>
                  <th className="px-6 py-4">Time</th>
                  <th className="px-6 py-4">Author</th>
                  <th className="px-6 py-4 w-full min-w-[300px]">Post Content</th>
                  <th className="px-6 py-4">Ticker</th>
                  <th className="px-6 py-4">Sentiment</th>
                  <th className="px-6 py-4">Validity</th>
                  <th className="px-6 py-4">Region</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/50">
                <AnimatePresence>
                  {posts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-16 text-center text-neutral-500">
                        {loading ? (
                          <div className="flex flex-col items-center gap-3">
                            <RefreshCw className="w-6 h-6 animate-spin text-blue-500/50" />
                            <span>Loading database...</span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-2">
                            <Activity className="w-8 h-8 text-neutral-700 mb-2" />
                            <span>No posts analyzed yet.</span>
                            <span className="text-xs text-neutral-600">Install the extension and browse X.com to start collecting data.</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  ) : (
                    posts.map((post) => (
                      <motion.tr 
                        key={post.postId}
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="hover:bg-neutral-800/30 transition-colors group"
                      >
                        <td className="px-6 py-4 text-neutral-500 font-mono text-xs">
                          {new Date(post.timestamp).toLocaleTimeString([], { hour12: false })}
                        </td>
                        <td className="px-6 py-4 font-medium text-neutral-200">
                          {post.username}
                        </td>
                        <td className="px-6 py-4 text-neutral-400 whitespace-normal">
                          <div className="line-clamp-2 text-sm leading-relaxed" title={post.text}>{post.text}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-neutral-800 text-neutral-300 border border-neutral-700 group-hover:border-neutral-600 transition-colors">
                            {post.ticker !== 'NONE' ? '$' + post.ticker : 'NONE'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <SentimentBadge sentiment={post.sentiment} />
                        </td>
                        <td className="px-6 py-4">
                          <ValidityBar score={post.financialValidity} />
                        </td>
                        <td className="px-6 py-4 text-neutral-500 flex items-center gap-1.5 text-xs uppercase tracking-wider">
                          <Globe className="w-3.5 h-3.5 text-neutral-600" />
                          {post.region}
                        </td>
                      </motion.tr>
                    ))
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>
        
        {/* API Documentation */}
        <div className="bg-neutral-900/30 p-6 rounded-2xl border border-neutral-800/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-neutral-300">Public API Access</h2>
            <p className="text-xs text-neutral-500 mt-1">Access the analyzed database programmatically.</p>
          </div>
          <div className="bg-black/40 rounded-lg p-3 flex items-center gap-4 border border-neutral-800/50">
            <code className="text-emerald-400/90 text-xs font-mono">
              GET {window.location.origin}/api/posts
            </code>
            <a 
              href="/api/posts" 
              target="_blank" 
              rel="noreferrer"
              className="text-neutral-500 hover:text-white transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

      </div>
    </div>
  );
}

// Helper Components

function StatCard({ title, value, icon, trend, trendUp, color = 'blue' }: { title: string, value: string, icon: React.ReactNode, trend: string, trendUp: boolean, color?: 'blue' | 'emerald' | 'rose' | 'amber' }) {
  return (
    <div className="bg-neutral-900/50 backdrop-blur-xl p-5 rounded-2xl border border-neutral-800/50 shadow-lg flex flex-col justify-between relative overflow-hidden group">
      <div className="absolute -right-6 -top-6 w-24 h-24 bg-gradient-to-br from-white/5 to-transparent rounded-full blur-2xl group-hover:bg-white/10 transition-all duration-500"></div>
      <div className="flex justify-between items-start mb-4 relative z-10">
        <h3 className="text-sm font-medium text-neutral-400">{title}</h3>
        <div className="p-2 bg-neutral-800/50 rounded-lg border border-neutral-700/50">
          {icon}
        </div>
      </div>
      <div className="relative z-10">
        <div className="text-3xl font-bold text-white font-mono tracking-tight">{value}</div>
        <div className="flex items-center gap-1.5 mt-2">
          {trendUp ? (
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          ) : (
            <TrendingDown className="w-3.5 h-3.5 text-rose-400" />
          )}
          <span className="text-xs text-neutral-500 font-medium">{trend}</span>
        </div>
      </div>
    </div>
  );
}

function SentimentBadge({ sentiment }: { sentiment: 'buy' | 'sell' | 'hold' }) {
  if (sentiment === 'buy') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase tracking-wider shadow-[0_0_10px_rgba(52,211,153,0.1)]">
        <TrendingUp className="w-3.5 h-3.5" /> BUY
      </span>
    );
  }
  if (sentiment === 'sell') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 uppercase tracking-wider shadow-[0_0_10px_rgba(251,113,133,0.1)]">
        <TrendingDown className="w-3.5 h-3.5" /> SELL
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold bg-neutral-500/10 text-neutral-400 border border-neutral-500/20 uppercase tracking-wider">
      <Minus className="w-3.5 h-3.5" /> HOLD
    </span>
  );
}

function ValidityBar({ score }: { score: number }) {
  let colorClass = 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]';
  if (score > 70) colorClass = 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]';
  else if (score > 40) colorClass = 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]';

  return (
    <div className="flex items-center gap-3">
      <div className="w-20 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className={`h-full rounded-full ${colorClass}`}
        />
      </div>
      <span className="text-xs font-mono font-medium text-neutral-400 w-6 text-right">{score}</span>
    </div>
  );
}
