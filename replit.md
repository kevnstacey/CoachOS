# CoachOS

## Overview

CoachOS is a cloud-based, multi-tenant SaaS platform designed for professional coaches to manage their entire practice. The system provides a dual-interface architecture: a comprehensive management dashboard for coaches to handle client relationships, track progress, and leverage AI-powered insights, and a simplified client portal for end-users to engage with their goals, access resources, and interact with an AI companion for self-reflection.

The platform emphasizes data isolation through multi-tenancy, real-time collaboration features, and AI-driven coaching assistance powered by Google's Gemini API.

## Recent Changes (2025-11-07)

### Messages System Foundation (Tasks #6-8)
- **Database Schema**: Added `conversationId` field to messages table with performance indexes (conversation_idx, coach_idx, read_idx, created_at_idx) for efficient conversation grouping and queries
- **Backend API**: Implemented threaded messaging endpoints:
  - `GET /api/coach/conversations` - Returns conversation list with unread counts, last message preview, sorted by recent activity
  - `GET /api/conversations/:conversationId/messages` - Fetches all messages in a conversation with participant validation
  - `POST /api/conversations/:conversationId/read` - Marks all unread messages as read with authorization
- **Storage Layer**: Added `getCoachConversations()`, `getConversationMessages()`, `generateConversationId()`, and `markConversationAsRead()` methods with consistent ID generation using sorted participant user IDs
- **Frontend**: Created CoachMessagesView component with conversation list, unread badges, search, auto-refresh (5s polling), and avatar initials
- **Security**: Fixed critical authorization vulnerability - replaced substring-based `includes()` check with proper participant validation (split, verify length and membership)

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework Choice: React with Vite**
- **Rationale**: The project uses React with Vite for fast development and optimal build performance. While the original plan called for Next.js, the current implementation uses a client-side React application with Vite, which provides excellent developer experience and fast hot module replacement.
- **TypeScript**: Strongly typed throughout for type safety and better developer experience.
- **Routing**: Uses Wouter for lightweight client-side routing, distinguishing between coach and client interfaces based on user roles.

**UI Component System: Shadcn/UI + Radix UI**
- **Rationale**: Provides accessible, composable UI primitives that follow Material Design 3 principles as outlined in design guidelines.
- **Styling**: Tailwind CSS with custom design tokens for consistent spacing (2, 4, 6, 8, 12, 16 units), typography (Inter font family), and color schemes supporting both light and dark modes.
- **Component Architecture**: Reusable components organized by function (ClientCard, GoalCard, StatsCard, ChatInterface, etc.) with clear separation of concerns.

**State Management Strategy**
- **Server State**: TanStack Query (React Query) handles all server-side data fetching, caching, and synchronization with aggressive stale time settings to minimize unnecessary requests.
- **Authentication State**: Custom useAuth hook wraps React Query to provide user authentication status and role-based access control.
- **Local UI State**: React hooks (useState, useEffect) for component-level state management.

### Backend Architecture

**Framework: Express.js with TypeScript**
- **Rationale**: Lightweight, flexible Node.js framework enabling rapid development of RESTful APIs with full TypeScript support.
- **API Design**: RESTful endpoints organized around resources (/api/goals, /api/clients, /api/check-ins) with clear separation between coach and client access patterns.
- **Session Management**: Express-session with PostgreSQL-backed session store for persistent authentication across requests.

**Authentication & Authorization**
- **Strategy**: OpenID Connect (OIDC) integration with Replit Auth using Passport.js strategy.
- **Session Storage**: PostgreSQL-backed sessions via connect-pg-simple for horizontal scalability.
- **Role-Based Access Control**: User roles ('coach' vs 'client') determine API access and UI presentation. Middleware (isAuthenticated) protects all authenticated routes.

**Data Layer Pattern**
- **Storage Abstraction**: Storage interface (IStorage) provides clean separation between business logic and database operations.
- **ORM**: Drizzle ORM with Neon serverless PostgreSQL driver for type-safe database access.
- **Multi-Tenancy**: Every client-related table includes coachId foreign key ensuring strict data isolation between coaches.

### Database Design

**Primary Database: PostgreSQL via Neon**
- **Rationale**: Serverless PostgreSQL provides managed infrastructure, automatic scaling, and connection pooling without operational overhead.
- **Connection Strategy**: Uses Neon's WebSocket-based driver for serverless environments with connection pooling managed by Neon.

**Schema Architecture - Multi-Tenant Model**
- **Users Table**: Central identity table storing authentication details and user profiles.
- **Coaches Table**: One-to-one with users, stores coaching business metadata (businessName, specialization).
- **Clients Table**: Links users to their coach via coachId, establishing the tenant boundary.
- **Goals, CheckIns, Messages, Resources, Exercises**: All include both clientId and coachId for enforcing data isolation and efficient querying.
- **AI Conversations**: Stores chat history as JSONB for flexibility with message structure while maintaining relational integrity.

**Migration Strategy**
- Drizzle Kit manages schema migrations with version control.
- Schema definitions in TypeScript provide type safety across application layers.

### AI Integration

**Provider: Google Gemini API**
- **Model**: gemini-1.5-flash for fast, cost-effective responses.
- **Use Cases**: 
  - AI companion for client self-reflection and goal tracking
  - Session preparation insights for coaches
  - Strategy session analysis
- **Implementation**: Streaming and non-streaming response generation with customizable system prompts for different coaching contexts.
- **Conversation Management**: Message history stored in database, formatted for Gemini's expected structure (user/model roles).

### Build & Deployment Architecture

**Development Environment**
- Vite dev server with HMR for frontend
- tsx for running TypeScript server code directly
- Replit-specific plugins for enhanced developer experience

**Production Build Process**
- Frontend: Vite builds optimized bundle to dist/public
- Backend: esbuild bundles server code as ESM module to dist/
- Single deployment artifact containing both frontend static assets and Node.js server

**Environment Configuration**
- DATABASE_URL: Neon PostgreSQL connection string
- GEMINI_API_KEY: Google AI API credentials
- SESSION_SECRET: Session encryption key
- ISSUER_URL, REPL_ID: Replit authentication configuration

## External Dependencies

### Cloud Services
- **Neon Database**: Managed PostgreSQL with serverless driver (@neondatabase/serverless)
- **Replit Auth**: OpenID Connect authentication provider
- **Google Gemini AI**: Large language model API for conversational AI (@google/genai)

### Frontend Libraries
- **React Query (@tanstack/react-query)**: Server state management and caching
- **Radix UI**: Accessible component primitives (20+ components including dialogs, dropdowns, tooltips)
- **Tailwind CSS**: Utility-first styling framework
- **Wouter**: Lightweight client-side routing
- **date-fns**: Date manipulation and formatting
- **Lucide React**: Icon library

### Backend Libraries
- **Express.js**: Web server framework
- **Drizzle ORM**: Type-safe database toolkit (drizzle-orm + drizzle-kit)
- **Passport**: Authentication middleware with OpenID Client strategy
- **connect-pg-simple**: PostgreSQL session store
- **zod + drizzle-zod**: Runtime type validation integrated with database schema

### Development Tools
- **Vite**: Build tool and dev server
- **TypeScript**: Type system across entire stack
- **tsx**: TypeScript execution for Node.js
- **esbuild**: Production bundler for backend code