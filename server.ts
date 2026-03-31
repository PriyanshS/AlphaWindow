import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { Pool } from 'pg';
import fs from 'fs';
import path from 'path';

// Initialize Postgres Connection Pool
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: 'X',
});

// Initialize database schema
async function initializeDatabase() {
  const client = await pool.connect();
  try {
    // Create posts table if it doesn't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS posts (
        id SERIAL PRIMARY KEY,
        "postId" VARCHAR(255) UNIQUE NOT NULL,
        username VARCHAR(255) NOT NULL,
        text TEXT NOT NULL,
        "financialValidity" INTEGER DEFAULT 50,
        region VARCHAR(100) DEFAULT 'Global',
        ticker VARCHAR(10) DEFAULT 'NONE',
        sentiment VARCHAR(20) DEFAULT 'hold',
        timestamp BIGINT NOT NULL,
        "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    // Create index on timestamp for faster queries
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_posts_timestamp ON posts(timestamp DESC);
    `);
    
    console.log("Database initialized successfully");
  } catch (error) {
    console.error("Failed to initialize database:", error);
    throw error;
  } finally {
    client.release();
  }
}

async function startServer() {
  // Initialize database first
  await initializeDatabase();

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

      const postData = {
        postId: String(postId),
        username: String(username),
        text: String(text),
        financialValidity: 50,
        region: 'Global',
        ticker: 'NONE',
        sentiment: 'hold',
        timestamp: Number(timestamp)
      };

      // Save to PostgreSQL
      await pool.query(
        `INSERT INTO posts ("postId", username, text, "financialValidity", region, ticker, sentiment, timestamp)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT ("postId") DO NOTHING`,
        [postData.postId, postData.username, postData.text, postData.financialValidity, postData.region, postData.ticker, postData.sentiment, postData.timestamp]
      );

      res.json({ success: true, data: postData });
    } catch (error) {
      console.error("Analysis Error:", error);
      res.status(500).json({ 
        error: 'Failed to analyze post', 
        details: error instanceof Error ? error.message : String(error)
      });
    }
  };

  server.post('/api/analyze', handleAnalyze);
  server.get('/api/analyze', handleAnalyze);

  // API endpoint to retrieve posts
  server.get('/api/posts', async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT "postId", username, text, "financialValidity", region, ticker, sentiment, timestamp
         FROM posts
         ORDER BY timestamp DESC
         LIMIT 100`
      );
      const posts = result.rows;
      res.json({ success: true, data: posts });
    } catch (error) {
      console.error("Fetch Error:", error);
      res.status(500).json({ error: 'Failed to fetch posts' });
    }
  });

  // API endpoint to reset database (delete all posts)
  server.post('/api/reset', async (req, res) => {
    try {
      await pool.query('DELETE FROM posts');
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
      await pool.query('DELETE FROM posts');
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

  const httpServer = server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('Shutting down gracefully...');
    httpServer.close(async () => {
      await pool.end();
      console.log('Pool closed');
      process.exit(0);
    });
  });

  process.on('SIGTERM', async () => {
    console.log('Shutting down gracefully...');
    httpServer.close(async () => {
      await pool.end();
      console.log('Pool closed');
      process.exit(0);
    });
  });
}

startServer();
