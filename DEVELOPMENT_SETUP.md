# Smart School - Development Setup Guide

This guide will help you set up the Smart School project for local development.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Detailed Setup](#detailed-setup)
  - [1. Clone and Install](#1-clone-and-install)
  - [2. Environment Configuration](#2-environment-configuration)
  - [3. Database Setup](#3-database-setup)
  - [4. Starting Services](#4-starting-services)
- [Running Individual Services](#running-individual-services)
- [Docker Setup](#docker-setup)
- [Demo Accounts](#demo-accounts)
- [Ports Reference](#ports-reference)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| Node.js | 18+ | Required for all services |
| npm | Latest | Package manager |
| Git | Latest | Version control |
| PostgreSQL | 14+ | Production database (SQLite for dev) |
| Xcode | 14+ | Required for iOS development |
| Android Studio | Latest | Required for Android development |
| Docker | Latest | Optional, for containerized setup |

---

## Project Structure

```
smart-school/
├── backend/              # Express + TypeScript API (Port 4000)
├── frontend-web/         # Nuxt 3 + Vue 3 Web App (Port 3000)
├── frontend-mobile/      # Quasar + Capacitor Mobile App
├── mobile-app/           # Expo + React Native App (Port 8081)
├── prisma/               # Database Schema & Seeds
├── infra/                # Docker & Infrastructure
└── docs/                 # Documentation
```

---

## Quick Start

Run all services with a single command:

```bash
# Install all dependencies
npm run setup

# Start all services concurrently
npm run dev
```

This will start:
- Backend API on http://localhost:4000
- Frontend Web on http://localhost:3000
- API Documentation on http://localhost:4000/api-docs

---

## Detailed Setup

### 1. Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd smart-school

# Install dependencies for all workspaces
npm install

# Or use the setup script (also creates env files)
npm run setup
```

### 2. Environment Configuration

Copy the example environment files and configure them:

```bash
# Copy all .env.example files
npm run setup:env
```

Or manually copy each file:

```bash
# Root
cp .env.example .env

# Backend
cp backend/.env.example backend/.env

# Frontend Web
cp frontend-web/.env.example frontend-web/.env

# Frontend Mobile
cp frontend-mobile/.env.example frontend-mobile/.env

# Mobile App (Expo)
cp mobile-app/.env.example mobile-app/.env
```

#### Backend Environment Variables (`backend/.env`)

```env
# Server
NODE_ENV=development
PORT=4000

# Security
JWT_SECRET=your-secret-key-change-in-production
BCRYPT_ROUNDS=10

# Database (SQLite for development)
DATABASE_URL="file:./dev.db"

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:8080,capacitor://localhost

# File Upload
MAX_FILE_SIZE=10485760

# Feature Flags
ENABLE_OFFLINE_SYNC=true
ENABLE_PUSH_NOTIFICATIONS=false
ENABLE_EMAIL_NOTIFICATIONS=false
```

#### Frontend Web Environment Variables (`frontend-web/.env`)

```env
NUXT_PUBLIC_API_BASE=http://localhost:4000/api
NUXT_PUBLIC_APP_NAME=Smart School
NUXT_PUBLIC_APP_VERSION=1.0.0
NUXT_TELEMETRY_DISABLED=1
```

#### Mobile App Environment Variables (`mobile-app/.env`)

```env
API_BASE_URL=http://localhost:4000/api
API_TIMEOUT=10000
DEFAULT_SCHOOL_CODE=default
ENABLE_BIOMETRIC_AUTH=true
APP_NAME=Smart School
ENVIRONMENT=development
DEV_TOOLS_ENABLED=true
DEBUG_MODE=true
```

### 3. Database Setup

The project uses Prisma ORM with SQLite for development:

```bash
# Navigate to backend
cd backend

# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# Seed the database with demo data
npm run seed

# (Optional) Seed multi-tenant data
npm run seed:multitenant

# (Optional) Create super admin user
npm run seed:superadmin
```

#### Database Management Commands

```bash
# Open Prisma Studio (visual database browser)
npx prisma studio

# Reset database (drop all data and re-migrate)
npx prisma migrate reset

# View database schema
npx prisma db pull
```

### 4. Starting Services

#### Start All Services (Recommended)

```bash
# From root directory
npm run dev
```

#### Start Services Individually

Open separate terminals for each service:

**Terminal 1 - Backend API:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend Web:**
```bash
cd frontend-web
npm run dev
```

**Terminal 3 - Mobile App (Expo):**
```bash
cd mobile-app
npm start
```

---

## Running Individual Services

### Backend API

```bash
cd backend

# Development (with hot reload)
npm run dev

# Build for production
npm run build

# Run production build
npm start

# Run with debugging
DEBUG=* npm run dev
```

**Available at:** http://localhost:4000
**API Documentation:** http://localhost:4000/api-docs

### Frontend Web (Nuxt)

```bash
cd frontend-web

# Development (with hot reload)
npm run dev

# Build for production
npm run build

# Preview production build
npm run start

# Generate static site
npm run generate
```

**Available at:** http://localhost:3000

### Mobile App (Expo)

```bash
cd mobile-app

# Start Expo development server
npm start

# Run on iOS Simulator
npm run ios

# Run on Android Emulator
npm run android

# Run on Web Browser
npm run web
```

**Development Options:**
- Press `i` to open iOS simulator
- Press `a` to open Android emulator
- Press `w` to open in web browser
- Scan QR code with Expo Go app on physical device

### Frontend Mobile (Quasar)

```bash
cd frontend-mobile

# Development
npm run dev

# Build for Android
npm run build-android

# Build for iOS
npm run build-ios
```

---

## Docker Setup

### Quick Docker Start

```bash
# Start all services with Docker
npm run docker:up

# Stop all services
npm run docker:down
```

### Full Stack with Docker Compose

```bash
# Start the complete stack (backend, web, database, redis)
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Mobile Development with Docker

```bash
# Start mobile development environment
docker-compose -f docker-compose.mobile.yml up -d

# Services included:
# - Backend API (4000)
# - PostgreSQL (5432)
# - Redis (6379)
# - Web Frontend (3000)
# - Mobile Dev Server (8081, 19000, 19001)
# - Grafana (3001)
# - Prometheus (9090)
# - MinIO (9000)
```

---

## Demo Accounts

After seeding the database, you can use these test accounts:

| Role | Email | Password |
|------|-------|----------|
| Super Admin | superadmin@smartschool.com | superadmin123 |
| Admin | admin@velocityhigh.edu | management123 |
| Principal | principal@velocityhigh.edu | management123 |
| Teacher | math.teacher@velocityhigh.edu | teacher123 |
| Student | john.doe@velocityhigh.edu | student123 |
| Parent | parent.doe@gmail.com | parent123 |

---

## Ports Reference

| Service | Port | URL |
|---------|------|-----|
| Backend API | 4000 | http://localhost:4000 |
| API Documentation | 4000 | http://localhost:4000/api-docs |
| Frontend Web | 3000 | http://localhost:3000 |
| Expo Dev Server | 8081 | http://localhost:8081 |
| Expo DevTools | 19000 | http://localhost:19000 |
| PostgreSQL | 5432 | - |
| Redis | 6379 | - |
| Prisma Studio | 5555 | http://localhost:5555 |
| Grafana | 3001 | http://localhost:3001 |
| Prometheus | 9090 | http://localhost:9090 |
| MinIO | 9000 | http://localhost:9000 |

---

## NPM Scripts Reference

### Root Level

| Command | Description |
|---------|-------------|
| `npm run dev` | Start all services concurrently |
| `npm run dev:backend` | Start backend only |
| `npm run dev:web` | Start frontend web only |
| `npm run dev:mobile` | Start frontend mobile only |
| `npm run build` | Build all projects |
| `npm run build:backend` | Build backend |
| `npm run build:web` | Build web frontend |
| `npm run build:mobile` | Build mobile frontend |
| `npm run build:android` | Build Android APK |
| `npm run build:ios` | Build iOS IPA |
| `npm run docker:up` | Start Docker containers |
| `npm run docker:down` | Stop Docker containers |
| `npm run test` | Run tests (all workspaces) |
| `npm run lint` | Run linting (all workspaces) |
| `npm run typecheck` | Run TypeScript checks |
| `npm run setup` | Install dependencies + setup env |
| `npm run setup:env` | Copy .env.example files |

### Backend

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with hot reload |
| `npm run build` | Compile TypeScript |
| `npm run start` | Run compiled app |
| `npm run seed` | Seed database |
| `npm run seed:multitenant` | Seed multi-tenant data |
| `npm run seed:superadmin` | Create super admin |

### Frontend Web

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Nuxt dev server |
| `npm run build` | Build for production |
| `npm run start` | Preview production build |

### Mobile App (Expo)

| Command | Description |
|---------|-------------|
| `npm start` | Start Expo dev server |
| `npm run android` | Run on Android |
| `npm run ios` | Run on iOS |
| `npm run web` | Run on web browser |

---

## Troubleshooting

### Common Issues

#### Port Already in Use

```bash
# Find process using port
lsof -i :4000

# Kill process
kill -9 <PID>
```

#### Node Module Issues

```bash
# Clear node_modules and reinstall
rm -rf node_modules
rm -rf */node_modules
npm install
```

#### Prisma Issues

```bash
# Regenerate Prisma client
cd backend
npx prisma generate

# Reset database completely
npx prisma migrate reset
```

#### Expo/React Native Issues

```bash
# Clear Expo cache
cd mobile-app
npx expo start -c

# Clear Metro bundler cache
npx react-native start --reset-cache
```

#### Memory Issues (Frontend Web)

The Nuxt dev server is configured with increased memory (4GB). If you still face issues:

```bash
# Increase Node memory limit
NODE_OPTIONS="--max-old-space-size=8192" npm run dev
```

### Getting Help

- Check the [README.md](./README.md) for general information
- Review [AUTHENTICATION_GUIDE.md](./AUTHENTICATION_GUIDE.md) for auth details
- Check [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment instructions

---

## Development Tips

1. **Use Prisma Studio** for database management:
   ```bash
   cd backend && npx prisma studio
   ```

2. **API Testing**: Access Swagger documentation at http://localhost:4000/api-docs

3. **Mobile Testing**: Use Expo Go app on your physical device for quick testing

4. **Hot Reload**: All services support hot reload - changes are reflected automatically

5. **TypeScript**: Run `npm run typecheck` before committing to catch type errors

6. **Linting**: Run `npm run lint` to ensure code style consistency
