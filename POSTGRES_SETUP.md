# PostgreSQL Setup Guide for X-Analyzer

This application has been migrated from Firebase to PostgreSQL. Follow these steps to set up your local database.

## Step 1: Install PostgreSQL

### macOS (using Homebrew)
```bash
brew install postgresql@15
brew services start postgresql@15
```

### Linux (Ubuntu/Debian)
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

### Windows
Download and install from: https://www.postgresql.org/download/windows/

## Step 2: Create the Database and User

Open PostgreSQL terminal:
```bash
psql -U postgres
```

Then run:
```sql
-- Create the database named "X"
CREATE DATABASE "X";

-- (Optional) Create a user if you don't want to use the default 'postgres' user
-- CREATE USER x_analyzer WITH PASSWORD 'your_password';
-- GRANT ALL PRIVILEGES ON DATABASE "X" TO x_analyzer;
```

Exit with: `\q`

## Step 3: Configure Environment Variables

Create a `.env` file in the project root (already provided as `.env.example`):

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
PORT=3000
NODE_ENV=development
```

Update the credentials if you created a custom user.

## Step 4: Install Dependencies

```bash
npm install
```

## Step 5: Run the Application

The database tables will be created automatically on first run:

```bash
npm run dev
```

The server will initialize the database schema and start on `http://localhost:3000`

## Database Schema

The application creates a single `posts` table with the following structure:

```sql
CREATE TABLE posts (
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

CREATE INDEX idx_posts_timestamp ON posts(timestamp DESC);
```

## Usage

- **Analyze Posts**: POST/GET `/api/analyze` - Receives posts from Chrome extension
- **Retrieve Posts**: GET `/api/posts` - Returns last 100 posts ordered by timestamp
- **Reset Database**: POST `/api/reset` - Deletes all posts
- **Auto-reset**: Database auto-resets every 24 hours

## Verification

To verify the setup, connect to PostgreSQL and check the database:

```bash
psql -U postgres -d "X"
```

Then run:
```sql
\dt  -- List all tables
SELECT COUNT(*) FROM posts;  -- Check number of posts
```

## Troubleshooting

### "Connection refused"
- Make sure PostgreSQL is running: `sudo systemctl status postgresql`
- Check if the environment variables in `.env` match your setup

### "database 'X' does not exist"
- Create the database manually using the SQL commands in Step 2

### "role 'postgres' does not exist"
- Use your system's default PostgreSQL user or create a custom user as shown in Step 2

## Migration from Firebase (Already Done)

- ✓ Removed Firebase dependencies from `package.json`
- ✓ Added PostgreSQL (pg) driver
- ✓ Replaced all Firestore queries with SQL queries
- ✓ Created automatic schema initialization on server start
- ✓ Updated API endpoints to use PostgreSQL
