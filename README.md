<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# X-Market Analyzer

Real-time financial sentiment engine for X (formerly Twitter). This application analyzes posts in real-time to determine market sentiment for various tickers.

## Migration to PostgreSQL

This project has been migrated from Firebase to PostgreSQL for better local development and data control.

## Run Locally

### Prerequisites
- **Node.js** (v18+)
- **PostgreSQL** (v14+)

### Step 1: Database Setup
The application requires a PostgreSQL database named `X`. Follow the detailed instructions in [POSTGRES_SETUP.md](./POSTGRES_SETUP.md) to set up your local database.

Quick start:
```bash
sudo -u postgres psql -c 'CREATE DATABASE "X";'
```

### Step 2: Configure Environment
Create a `.env` file in the root directory (copy from `.env.example` if available):
```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
PORT=3000
```

### Step 3: Install & Start
1. Install dependencies:
   ```bash
   npm install
   ```
2. Run the application:
   ```bash
   npm run dev
   ```
The server will automatically initialize the database schema and start on `http://localhost:3000`.

## Chrome Extension Setup
To collect live data, install the included Chrome extension. See the **Extension Setup** section in the Dashboard for instructions and the required `manifest.json` and `content.js` files.
