# HubSpot Contact Cleaner

A beautiful web app for uploading CSV contacts, introducing synthetic data flaws, cleaning them with an AI-powered bot, and comparing before/after results.

## Features

- 📤 **CSV Upload**: Upload your contact lists
- 🎲 **Synthetic Flaws**: Automatically generates realistic data issues
- 🤖 **Cleanup Bot**: AI-powered data cleaning with visual progress
- 📊 **Analytics**: Beautiful charts showing data health and issues
- 🔄 **Comparison**: Side-by-side and diff views of changes
- 🚀 **HubSpot Integration**: Push cleaned contacts directly to HubSpot

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file (optional for HubSpot integration):
```bash
cp .env.example .env
# Add your HubSpot API key to .env
```

3. Start the development server:
```bash
npm run dev
```

The app will be available at:
- Frontend: http://localhost:5173
- Backend: http://localhost:3001

## Usage

### 1. Upload Contacts
- Drag and drop a CSV file or click to browse
- Or generate sample data with synthetic flaws

### 2. View Issues
- See data health score and issue breakdown
- Interactive charts and detailed contact table
- Color-coded status indicators

### 3. Run Cleanup Bot
- Click "Start Cleanup" to fix issues
- Watch the bot analyze and repair data in real-time
- Preview cleaned results

### 4. Compare Results
- View side-by-side comparison of flawed vs cleaned data
- Switch to diff view for detailed field changes
- See improvement percentage

### 5. Push to HubSpot (Optional)
- Configure your HubSpot API key in settings
- Push cleaned contacts directly to HubSpot

## CSV Format

Your CSV should include these columns (flexible naming):
- `firstName` or `first_name`
- `lastName` or `last_name`
- `email`
- `phone` or `telephone`
- `company` or `organization`

## Tech Stack

- **Frontend**: React, Vite, Tailwind CSS
- **Charts**: Recharts
- **Backend**: Express.js
- **CSV Parsing**: PapaParse
- **HubSpot**: @hubspot/api-client

## License

MIT
