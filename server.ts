import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, getDocs, collection, query, orderBy, limit, deleteDoc } from 'firebase/firestore';
import fs from 'fs';
import path from 'path';

// Load Firebase config
const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
let firebaseConfig;
try {
  firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
} catch (e) {
  console.error("Failed to load firebase-applet-config.json", e);
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

async function startServer() {
  const server = express();
  const PORT = process.env.PORT || 3000;

  // Add manual CORS headers for all routes as a fallback
  server.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
    next();
  });

  server.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));
  server.use(express.json());

  // API endpoint to receive posts from Chrome Extension (Supports both POST and GET for no-cors)
  const handleAnalyze = async (req, res) => {
    try {
      // Support both body (POST) and query (GET)
      const postId = req.body.postId || req.query.postId;
      const username = req.body.username || req.query.username;
      const text = req.body.text || req.query.text;
      const timestamp = req.body.timestamp || req.query.timestamp;

      if (!postId || !username || !text || !timestamp) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Analyze with Gemini
      const currentKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
      if (!currentKey) {
        throw new Error("API Key is missing from environment variables.");
      }
      const ai = new GoogleGenAI({ apiKey: currentKey.trim() });
      
      const prompt = `Analyze the following social media post regarding financial markets.
      Post text: "${text}"
      
      Extract the following information:
      - financialValidity: A score from 0 to 100 indicating how valid or impactful this post is financially.
      - region: The geographic region this post is most relevant to (e.g., "US", "Europe", "Asia", "Global").
      - ticker: The stock ticker symbol this news most closely affects (e.g., "AAPL", "TSLA"). If none, use "NONE".
      - sentiment: The sentiment of the post regarding the ticker. Must be exactly one of: "buy", "sell", or "hold".
      `;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              financialValidity: { type: Type.NUMBER },
              region: { type: Type.STRING },
              ticker: { type: Type.STRING },
              sentiment: { type: Type.STRING, enum: ['buy', 'sell', 'hold'] }
            },
            required: ['financialValidity', 'region', 'ticker', 'sentiment']
          }
        }
      });

      const analysis = JSON.parse(response.text || '{}');

      const postData = {
        postId: String(postId),
        username: String(username),
        text: String(text),
        financialValidity: Number(analysis.financialValidity) || 0,
        region: String(analysis.region) || 'Unknown',
        ticker: String(analysis.ticker) || 'NONE',
        sentiment: ['buy', 'sell', 'hold'].includes(analysis.sentiment) ? analysis.sentiment : 'hold',
        timestamp: Number(timestamp)
      };

      // Save to Firestore
      await setDoc(doc(db, 'posts', postData.postId), postData);

      res.json({ success: true, data: postData });
    } catch (error) {
      console.error("Analysis Error:", error);
      const currentKey = process.env.GEMINI_API_KEY || process.env.API_KEY || 'MISSING_KEY';
      res.status(500).json({ 
        error: 'Failed to analyze post', 
        details: error instanceof Error ? error.message : String(error),
        debugKeyStart: currentKey.substring(0, 4),
        envKeys: Object.keys(process.env).filter(k => k.includes('KEY') || k.includes('GEMINI') || k.includes('API'))
      });
    }
  };

  server.post('/api/analyze', handleAnalyze);
  server.get('/api/analyze', handleAnalyze);

  // API endpoint to retrieve posts
  server.get('/api/posts', async (req, res) => {
    try {
      const q = query(collection(db, 'posts'), orderBy('timestamp', 'desc'), limit(100));
      const querySnapshot = await getDocs(q);
      const posts = querySnapshot.docs.map(doc => doc.data());
      res.json({ success: true, data: posts });
    } catch (error) {
      console.error("Fetch Error:", error);
      res.status(500).json({ error: 'Failed to fetch posts' });
    }
  });

  // API endpoint to reset database (24 hours)
  server.post('/api/reset', async (req, res) => {
    try {
      const q = query(collection(db, 'posts'));
      const querySnapshot = await getDocs(q);
      const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
      res.json({ success: true, message: 'Database reset successfully' });
    } catch (error) {
      console.error("Reset Error:", error);
      res.status(500).json({ error: 'Failed to reset database' });
    }
  });

  // Automatic 24-hour reset
  setInterval(async () => {
    try {
      console.log("Running automatic 24-hour database reset...");
      const q = query(collection(db, 'posts'));
      const querySnapshot = await getDocs(q);
      const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);
      console.log("Automatic reset completed.");
    } catch (error) {
      console.error("Automatic reset error:", error);
    }
  }, 24 * 60 * 60 * 1000);

  // Catch-all for undefined API routes to ensure we always return JSON, not HTML
  server.use('/api/*', (req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    server.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    server.use(express.static(distPath));
    server.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
