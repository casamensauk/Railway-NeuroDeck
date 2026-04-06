# Spoke App Template

Template for creating new spoke apps with shared styling and security features.

## Features

- Portal Pass SSO authentication
- AES-256-GCM encryption for sensitive data
- Express session with PostgreSQL store (connect-pg-simple)
- Theme persistence to database via user profile columns
- ThemeProvider with `packages/ui` workspace package
- ProtectedRoute with auto-redirect to Portal Pass
- Drizzle ORM with Neon PostgreSQL
- React Query for data fetching
- Vite + TypeScript + Tailwind CSS

## Setup

1. Copy this folder to create your new app
2. Update `package.json` name field
3. Copy `.env.example` to `.env` and fill in values
4. Update `PORTAL_PASS_CLIENT_ID` in `.env` for your app
5. Run `npm install`
6. Run `npm run db:push` to create database tables
7. Run `npm run dev` to start development server

## Architecture

```
Provider hierarchy:
  QueryClientProvider
    ProfileAwareThemeProvider (bridges theme to DB)
      TooltipProvider
        BrowserRouter
          Routes (with ProtectedRoute wrappers)
```

### Theme System

- Theme colors, intensity, and text size are stored as columns on the `users` table
- `ProfileAwareThemeProvider` bridges `useProfile()` hook to the `ThemeProvider` from `@med-effects/ui`
- Changes are debounced (800ms) before persisting to the database
- localStorage is used as a fallback for instant hydration

### Authentication

- Portal Pass SSO via OAuth-like flow
- Session-based auth stored in PostgreSQL
- `ProtectedRoute` auto-redirects unauthenticated users to Portal Pass

### Encryption

- `server/encryption.ts` provides AES-256-GCM encryption
- Use `encrypt()` / `decrypt()` for sensitive fields in storage layer
- Supports lazy migration of existing plaintext data
