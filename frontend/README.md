# CRM·IQ Frontend

## Folder Structure

```
frontend/
├── index.html
├── package.json
├── vite.config.js
├── .env.example
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── services/
    │   └── api.js                   # All API calls (axios, all endpoints)
    ├── contexts/
    │   ├── AuthContext.jsx           # Auth state, login/logout/signup
    │   └── ProjectContext.jsx        # Projects list + active project
    ├── hooks/
    │   ├── useAuth.js
    │   └── useProject.js
    ├── components/
    │   ├── common/
    │   │   └── KPICard.jsx           # Reusable KPI metric card
    │   ├── dashboard/
    │   │   ├── RevenueChart.jsx
    │   │   ├── PipelineChart.jsx
    │   │   ├── RiskAndChurnCharts.jsx
    │   │   └── RecentActivity.jsx
    │   └── layout/
    │       ├── Sidebar.jsx           # Nav + project switcher + create project
    │       └── AppLayout.jsx         # Sidebar + <Outlet>
    └── pages/
        ├── DashboardPage.jsx
        ├── CustomersPage.jsx
        ├── SalesPage.jsx
        ├── AnalyticsPage.jsx
        ├── UploadPage.jsx
        ├── AIAgentPage.jsx
        ├── SettingsPage.jsx
        ├── AdminPage.jsx
        └── LoginPage.jsx             # exports LoginPage + SignupPage
```

## Setup

```bash
cd frontend
npm install
npm run dev
```

The dev server proxies `/api/*` to `http://localhost:5000` (your backend).

## Environment Variables

Copy `.env.example` to `.env`:

```
VITE_AI_AGENT_URL=   # optional: external AI demo URL
```

## What was fixed

- Created `services/api.js` — all API endpoints wired to correct backend routes
- Created `contexts/AuthContext.jsx` + `contexts/ProjectContext.jsx`
- Created `hooks/useAuth.js` + `hooks/useProject.js`
- Created all missing dashboard components (KPICard, RevenueChart, PipelineChart, RiskAndChurnCharts, RecentActivity)
- Created `Sidebar.jsx` with project switcher, "Create Project" dialog, nav links, user info, and logout
- Created `AppLayout.jsx` wrapping the sidebar + page outlet
- Rewrote `DashboardPage.jsx` — removed all demo/dummy data, shows real API data only
- Rewrote `AdminPage.jsx` — fully functional with real user management, role toggle, deactivate, platform analytics
- Rewrote `AIAgentPage.jsx` — real chat UI with message history, suggestion chips, and POST to `/ai/query`
- Added MUI theme with correct color tokens and component overrides
- Added routing with protected routes (redirects to /login if not authenticated)
- Auth token refresh interceptor in axios (auto-retries on 401)
