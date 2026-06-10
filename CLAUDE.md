# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SureManager is a full-stack project management application for small teams (5-20 people). It provides employee management, project tracking, task allocation with kanban boards, and product demand management.

**Tech Stack:**
- Electron 33 (desktop framework)
- React 18 + TypeScript (frontend)
- Express API server (Node.js backend)
- sql.js (SQLite compiled to WebAssembly) for database
- Tailwind CSS 4 (styling)
- Recharts (charts)
- Webpack 5 (build tool)

## Architecture

### Process Model
- **Electron Main Process** (`electron/main/`): Window management only, no database access
- **Backend Server** (`server/src/`): Express API server with sql.js for database operations
- **Renderer Process** (`src/`): React app that communicates with the backend server via REST API

### Data Flow
```
React Component → Service Class (src/services/*.ts) → API Client (src/services/api.ts)
    → HTTP fetch → Express Server (server/src/) → sql.js → SQLite file
```

### Key Directories
- `electron/main/index.ts`: Main process entry, window creation
- `electron/preload/index.ts`: Context bridge exposing window controls to renderer
- `server/src/`: Express backend with routes for employees, projects, tasks, demands
- `server/src/db/connection.ts`: sql.js database initialization and connection
- `src/services/api.ts`: API client for all backend communication
- `src/services/*.ts`: Service classes (employee, project, task, demand)
- `src/types/index.ts`: TypeScript interfaces and UI constants (status maps, options)
- `src/components/common/index.tsx`: Shared UI components (Button, Card, Modal, Table, etc.)
- `src/components/Layout/index.tsx`: App shell with sidebar navigation

### API Server
- Default URL: `http://223.247.96.246:3001/api` (configurable via `VITE_API_URL`)
- JWT-based authentication
- Routes: `/auth`, `/employees`, `/projects`, `/tasks`, `/demands`
- SQLite database stored at `server/data/suremanager.db`

## Development Commands

```bash
# Full development (runs all components)
npm run dev              # Start Electron + webpack-dev-server + backend server

# Individual components
npm run dev:renderer      # Start webpack-dev-server only (port 3000)
npm run dev:electron      # Start Electron (requires dev server running)
npm run server:dev        # Start Express backend server (port 3001)

# Building
npm run build:renderer    # Build frontend to dist/renderer
npm run build:main        # Build Electron main to dist/electron
npm run server:build      # Build Express server to server/dist

# Distribution
npm run make              # Create distributable installer (Electron Forge)
npm run start             # Run packaged Electron app

# Other
npm run typecheck         # Run TypeScript type checking
npm run lint              # Run ESLint
```

## Database

- Backend uses sql.js (WebAssembly-compiled SQLite) for database operations
- SQLite database stored at: `server/data/suremanager.db`
- Schema initialized from `database/schema.sql` on first launch
- Main tables: `employees`, `projects`, `tasks`, `task_assignments`, `product_requirements`, `task_requirements`, `progress_history`, `task_comments`

## Services Pattern

Each domain has a service class in `src/services/`:
- All methods are async
- Methods call the shared API client from `src/services/api.ts`
- Use `api.get()`, `api.post()`, `api.put()`, `api.delete()` methods

## UI Patterns

### Page Structure
Each page in `src/pages/` follows this pattern:
1. Local state with `useState` for form data, modals, loading
2. `useEffect` to load initial data
3. CRUD handlers calling service methods
4. Render with shared components from `src/components/common/`

### Common Components
Import from `../../components/common`:
- `Button`, `Card`, `Modal`, `Badge` - UI elements
- `Input`, `Select`, `TextArea` - Form controls
- `Table`, `TableRow`, `TableCell` - Data tables
- `Spinner`, `EmptyState`, `SearchInput`, `StatCard`, `ConfirmDialog`, `ProgressBar`

### Status/Priority Mappings
Use constants from `src/types/index.ts`:
- `TASK_STATUS_MAP`, `PROJECT_STATUS_MAP`, `DEMAND_STATUS_MAP`, `PRIORITY_MAP`
- Each has `label` and `color` (Tailwind classes split by space for style prop)

## Important Notes

- The Electron main process no longer handles database operations - all DB access goes through the Express backend
- The backend server must be running for the app to function (auto-started by `npm run dev`)
- Global shortcut `Ctrl+Shift+I` toggles DevTools in Electron
- Employee deletion is soft delete (sets `is_active = 0`)
- Task assignments use many-to-many relationship via `task_assignments` table