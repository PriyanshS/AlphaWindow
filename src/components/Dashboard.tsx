import React, { useEffect, useState } from 'react';
import { RefreshCw, Trash2, Download, Code, ExternalLink, Activity, Globe, TrendingUp } from 'lucide-react';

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
    // Refresh every 30 seconds
    const interval = setInterval(fetchPosts, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-neutral-200">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-neutral-900 flex items-center gap-3">
              <Activity className="w-8 h-8 text-blue-600" />
              X-Market Analyzer
            </h1>
            <p className="text-neutral-500 mt-1">Real-time financial sentiment analysis from X (Twitter) posts.</p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowExtensionCode(!showExtensionCode)}
              className="flex items-center gap-2 px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg font-medium transition-colors"
            >
              <Code className="w-4 h-4" />
              {showExtensionCode ? 'Hide Extension' : 'Get Extension'}
            </button>
            <button 
              onClick={fetchPosts}
              className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-medium transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button 
              onClick={resetDatabase}
              className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-700 hover:bg-red-100 rounded-lg font-medium transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Reset DB
            </button>
          </div>
        </header>

        {/* Extension Code Modal / Section */}
        {showExtensionCode && (
          <div className="bg-neutral-900 text-neutral-100 p-6 rounded-2xl shadow-lg border border-neutral-800 overflow-hidden">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Download className="w-5 h-5 text-blue-400" />
                Chrome Extension Setup
              </h2>
              <button onClick={() => setShowExtensionCode(false)} className="text-neutral-400 hover:text-white">Close</button>
            </div>
            <p className="text-neutral-400 mb-4 text-sm">
              Create a folder named <code>x-analyzer-extension</code>. Save the following two files inside it. Then go to <code>chrome://extensions/</code>, enable "Developer mode", and click "Load unpacked" to select the folder.
            </p>
            
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-neutral-300 mb-2">manifest.json</h3>
                <pre className="bg-black p-4 rounded-lg text-xs overflow-x-auto border border-neutral-800 text-green-400">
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
                <h3 className="text-sm font-medium text-neutral-300 mb-2">content.js</h3>
                <pre className="bg-black p-4 rounded-lg text-xs overflow-x-auto border border-neutral-800 text-blue-300">
{`// Auto-scroll and scrape script
// We use the public 'ais-pre-' URL to bypass the dev environment's authentication proxy
const API_URL = "` + window.location.origin.replace('ais-dev-', 'ais-pre-') + `/api/analyze";
const processedPosts = new Set();

async function analyzePost(postElement) {
  try {
    // Extract basic info
    const textElement = postElement.querySelector('[data-testid="tweetText"]');
    const userElement = postElement.querySelector('[data-testid="User-Name"]');
    
    if (!textElement || !userElement) {
      return; // Skip if it's an ad or malformed post
    }
    
    const text = textElement.innerText;
    const username = userElement.innerText.split('\\n')[0]; // Get display name
    
    // Create a unique ID based on content to avoid duplicates
    const postId = btoa(unescape(encodeURIComponent(text.substring(0, 20) + username))).substring(0, 15);
    
    if (processedPosts.has(postId)) return;
    processedPosts.add(postId);
    
    console.log(\`[X-Analyzer] Sending post by \${username} to backend...\`);
    
    // Send to our backend using standard POST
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
    
    // Safely parse the response to handle HTML error pages
    const responseText = await response.text();
    let data;
    try {
      data = JSON.parse(responseText);
    } catch (parseError) {
      console.error(\`[X-Analyzer] Server returned non-JSON (HTML) response. Status: \${response.status}\`);
      console.error(\`[X-Analyzer] Response snippet: \${responseText.substring(0, 200)}...\`);
      postElement.style.borderLeft = "4px solid #ef4444";
      return;
    }
    
    if (response.ok) {
      console.log(\`[X-Analyzer] Successfully analyzed:\`, data);
      postElement.style.borderLeft = "4px solid #3b82f6";
    } else {
      console.error(\`[X-Analyzer] Backend error:\`, data.error, data.details || data);
      postElement.style.borderLeft = "4px solid #ef4444";
    }
    
  } catch (err) {
    console.error("[X-Analyzer] Fetch/Network error:", err);
  }
}

async function scanPosts() {
  const posts = document.querySelectorAll('[data-testid="tweet"]');
  if (posts.length === 0) {
    console.log("[X-Analyzer] No posts found on screen. Waiting...");
    return;
  }
  
  // Process posts sequentially to avoid rate-limiting the backend/Gemini
  for (const post of posts) {
    await analyzePost(post);
    // Small delay between posts
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}

// Run periodically and scroll
async function loop() {
  await scanPosts();
  window.scrollBy(0, 800); // Auto-scroll down
  setTimeout(loop, 5000);
}
loop();

console.log("[X-Analyzer] Extension Loaded! Target API:", API_URL);`}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* Data Grid */}
        <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 overflow-hidden">
          <div className="p-6 border-b border-neutral-200 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-neutral-900">Analyzed Posts Database</h2>
            <span className="text-sm text-neutral-500 bg-neutral-100 px-3 py-1 rounded-full">
              {posts.length} records
            </span>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-neutral-600 border-b border-neutral-200">
                <tr>
                  <th className="px-6 py-4 font-medium">Time</th>
                  <th className="px-6 py-4 font-medium">Author</th>
                  <th className="px-6 py-4 font-medium w-1/3">Post Content</th>
                  <th className="px-6 py-4 font-medium">Ticker</th>
                  <th className="px-6 py-4 font-medium">Sentiment</th>
                  <th className="px-6 py-4 font-medium">Validity</th>
                  <th className="px-6 py-4 font-medium">Region</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {posts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-neutral-500">
                      {loading ? 'Loading database...' : 'No posts analyzed yet. Install the extension and browse X.com to start collecting data.'}
                    </td>
                  </tr>
                ) : (
                  posts.map((post) => (
                    <tr key={post.postId} className="hover:bg-neutral-50 transition-colors">
                      <td className="px-6 py-4 text-neutral-500 whitespace-nowrap">
                        {new Date(post.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="px-6 py-4 font-medium text-neutral-900 whitespace-nowrap">
                        {post.username}
                      </td>
                      <td className="px-6 py-4 text-neutral-600">
                        <div className="line-clamp-2" title={post.text}>{post.text}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-neutral-100 text-neutral-800 border border-neutral-200">
                          {post.ticker}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border
                          ${post.sentiment === 'buy' ? 'bg-green-50 text-green-700 border-green-200' : 
                            post.sentiment === 'sell' ? 'bg-red-50 text-red-700 border-red-200' : 
                            'bg-yellow-50 text-yellow-700 border-yellow-200'}`}>
                          {post.sentiment === 'buy' && <TrendingUp className="w-3 h-3" />}
                          {post.sentiment === 'sell' && <TrendingUp className="w-3 h-3 transform rotate-180" />}
                          {post.sentiment === 'hold' && <Activity className="w-3 h-3" />}
                          {post.sentiment.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-neutral-100 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${post.financialValidity > 70 ? 'bg-green-500' : post.financialValidity > 40 ? 'bg-yellow-500' : 'bg-red-500'}`}
                              style={{ width: post.financialValidity + '%' }}
                            />
                          </div>
                          <span className="text-xs font-medium text-neutral-600">{post.financialValidity}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-neutral-600 flex items-center gap-1.5 whitespace-nowrap">
                        <Globe className="w-3.5 h-3.5 text-neutral-400" />
                        {post.region}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        
        {/* API Documentation */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200">
          <h2 className="text-lg font-semibold text-neutral-900 mb-4">Public API Access</h2>
          <p className="text-sm text-neutral-600 mb-4">You can access the analyzed database programmatically using the following endpoint:</p>
          <div className="bg-neutral-900 rounded-lg p-4 flex items-center justify-between">
            <code className="text-green-400 text-sm font-mono">
              GET {window.location.origin}/api/posts
            </code>
            <a 
              href="/api/posts" 
              target="_blank" 
              rel="noreferrer"
              className="text-neutral-400 hover:text-white transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

      </div>
    </div>
  );
}
