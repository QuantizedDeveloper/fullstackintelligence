# FullstackIntelligence

**Application monitoring, infrastructure insights, and SEO analytics — in one platform.**

FullstackIntelligence helps developers understand the health and performance of their applications and websites through infrastructure monitoring, telemetry analytics, SEO insights, and AI-powered conversations.

## Overview

FullstackIntelligence brings application infrastructure and website performance information together in one dashboard.

### Core Features

- **Infrastructure Monitoring** — Monitor CPU, memory, disk, and application health.
- **API Monitoring** — Track API requests, successes, failures, and performance.
- **Database Monitoring** — Observe database operations, writes, errors, and storage metrics.
- **Business Event Tracking** — Track application events such as signups, logins, orders, and payments.
- **SEO Analytics** — Connect Google Search Console to view clicks, impressions, CTR, and average position.
- **PageSpeed Insights** — Analyze mobile and desktop website performance.
- **SEO Scanner** — Inspect websites for SEO-related issues.
- **AI Assistant** — Ask questions about your infrastructure and SEO data using supported AI providers.

## Technology Stack

- Next.js
- React
- JavaScript
- Tailwind CSS
- Firebase Authentication
- Firestore
- Lucide Icons

## Getting Started

### Prerequisites

- Node.js 22 or a compatible supported version
- npm
- A Firebase project
- A running FullstackIntelligence backend

### Installation

Clone the repository:

```bash
git clone https://github.com/QuantizedDeveloper/fullstackintelligence.git
cd fullstackintelligence
```

Install dependencies:

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the project root.

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

Fill in the Firebase values using your Firebase project configuration.

For production, replace the local API URL with your deployed backend URL.

**Important:** `NEXT_PUBLIC_` variables are included in the client-side application bundle. Never put private credentials or secret API keys in them.

### Run Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### Production Build

Build the application:

```bash
npm run build
```

Start the production server:

```bash
npm run start
```

## Project Structure

```text
src/
├── app/             # Next.js application routes
├── components/      # UI components and dashboards
├── lib/             # Firebase, API and AI utilities
└── ...
```

## Deployment

The frontend is designed to communicate with the FullstackIntelligence backend through its configured API base URL.

Cloudflare Workers deployment configuration should be maintained separately from application environment variables.

## Related Projects

- **Backend:** FullstackIntelligence API
- **Python SDK:** FullstackIntelligence Python SDK

## Development

Contributions, suggestions, and bug reports are welcome.

When reporting an issue, include the relevant error message and steps to reproduce it. Never include passwords, private API keys, or authentication tokens.

---

**FullstackIntelligence**  
*Understand your stack. Monitor your performance. Make better decisions.*