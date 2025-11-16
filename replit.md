# CoachOS

## Overview
CoachOS is a cloud-based, multi-tenant SaaS platform designed to empower professional coaches and their clients. It features a dual-interface architecture: a comprehensive management dashboard for coaches to manage clients, track progress, and utilize AI-powered insights, and a simplified client portal for engaging with goals, resources, and an AI companion for self-reflection. The platform prioritizes data isolation, real-time collaboration, and AI-driven coaching assistance.

### Recent Updates (November 2025)
**Phase 2B Completed - Advanced Features:**
- Client Invitation System: Coaches can invite clients via email with unique invitation codes, track invite status (pending/accepted/expired), and manage invitations with resend/revoke capabilities
- Client Onboarding: New clients accept invitations, complete profile setup wizard, set initial goals, and are automatically assigned to their coach
- Exercise Assignment System: Coaches can assign exercises from their library to specific clients, track completion status, and monitor engagement
- Client Exercise Portal: Clients view assigned exercises, mark them as completed, track progress, and filter by status
- AI Session Preparation: Coaches generate AI-powered insights before client meetings, analyzing goals, check-ins, messages, and exercises to surface progress summaries, emotional wellbeing, wins, challenges, and suggested discussion topics
- Session Prep UI: Dialog-based interface for coaches to generate and review AI insights, with regenerate capability and organized display of coaching recommendations

**Phase 3 In Progress - Advanced Analytics & Customization (November 2025):**
- Schema Enhancements: Added goal_timeframe enum (today/week/month/unscheduled), coach_ai_settings table for global AI configuration, client_ai_overrides table for per-client AI customization, file attachment support (JSONB) for exercises/resources, resource tagging system - COMPLETED
- Storage Layer: Implemented AI settings CRUD operations, UTC-based check-in streak calculation with DST handling, practice-wide analytics aggregation (client engagement, mood distribution, goal completion rates) using optimized SQL queries - COMPLETED
- Backend API: Storage interface expanded with methods for AI settings management, streak calculation, and analytics dashboards - COMPLETED
- Goals UI Enhancement: Client goals view now groups goals by timeframe (Today/This Week/This Month/Unscheduled) with fallback handling for legacy data. Coach goal creation/editing form includes timeframe selector with proper validation - COMPLETED
- Check-in Streak Display: Updated client dashboard to use UTC-normalized streak calculation, eliminating DST drift issues - COMPLETED
- Practice Analytics Dashboard: Built comprehensive analytics interface for coaches with summary stats (total clients, check-ins, goal completion rate, engagement rate), client engagement chart showing top 5 clients, mood distribution visualization with color-coded progress bars, and automated key insights - COMPLETED
- AI Settings UI: Implemented coach-wide AI settings configuration page at /coach/settings with shadcn Form pattern, allowing coaches to set global prompt, methodology, communication tone (supportive/direct/reflective/motivational/analytical), focus areas, avoid topics, and custom instructions for AI interactions. Uses proper schema alignment with Drizzle nullish contract (empty strings → null, empty arrays → null, tone "none" → null). Full CRUD functionality with loading states, toast notifications, and data persistence validated via e2e testing - COMPLETED
- File Attachment System: Complete file upload/download implementation for exercises and resources using object storage with GCS backend. Features include: object storage service layer with ACL policy enforcement, presigned URL generation for secure uploads, protected file serving with authentication, ObjectUploader component with Uppy integration for drag-and-drop, attachment management in exercise/resource forms, attachment display with download links in all coach and client views. Uses JSONB storage for attachment metadata (fileName, fileUrl, fileSize, fileType) - COMPLETED

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend is built with React and Vite, utilizing TypeScript for type safety. It employs Wouter for lightweight client-side routing. UI components are developed using Shadcn/UI and Radix UI, styled with Tailwind CSS, adhering to Material Design 3 principles with custom design tokens for consistent theming (light/dark mode). State management is handled by TanStack Query for server state, a custom `useAuth` hook for authentication, and React hooks for local UI state.

### Backend Architecture
The backend is an Express.js application written in TypeScript, providing RESTful APIs. It uses `express-session` with a PostgreSQL-backed store for session management. Authentication is handled via OpenID Connect (OIDC) integration with Replit Auth using Passport.js, with role-based access control (`coach` vs `client`). Data access is abstracted through a `Storage` interface, utilizing Drizzle ORM with Neon for type-safe PostgreSQL interactions. Multi-tenancy is enforced by including a `coachId` foreign key in all client-related tables for strict data isolation.

### Database Design
The primary database is PostgreSQL, provisioned through Neon for serverless scalability. The schema is multi-tenant, linking `Users` to `Coaches` and `Clients` via `coachId` to establish tenant boundaries. All client-specific data (Goals, CheckIns, Messages, Resources, Exercises) includes both `clientId` and `coachId`. AI conversation history is stored as JSONB. Drizzle Kit manages schema migrations.

### AI Integration
The platform integrates with Google's Gemini API (specifically `gemini-1.5-flash`) for various AI functionalities. These include an AI companion for client self-reflection, coaching session preparation insights, and strategy session analysis. The implementation supports both streaming and non-streaming responses, with customizable system prompts and database storage for conversation history.

### Build & Deployment Architecture
Development utilizes Vite for the frontend and `tsx` for the backend. The production build process involves Vite for frontend optimization and `esbuild` for bundling the backend. Environment variables manage configurations for the Neon PostgreSQL database, Gemini API key, session secret, and Replit authentication.

## External Dependencies

### Cloud Services
- **Neon Database**: Managed PostgreSQL service.
- **Replit Auth**: OpenID Connect provider for authentication.
- **Google Gemini AI**: Large language model API.

### Frontend Libraries
- **@tanstack/react-query**: Server state management.
- **Radix UI**: Accessible component primitives.
- **Tailwind CSS**: Utility-first CSS framework.
- **Wouter**: Lightweight client-side router.
- **date-fns**: Date utility library.
- **Lucide React**: Icon library.

### Backend Libraries
- **Express.js**: Web framework.
- **Drizzle ORM**: Type-safe ORM for TypeScript and PostgreSQL.
- **Passport.js**: Authentication middleware.
- **connect-pg-simple**: PostgreSQL session store for Express.
- **zod + drizzle-zod**: Runtime type validation.

### Development Tools
- **Vite**: Frontend build tool.
- **TypeScript**: Language for the entire stack.
- **tsx**: TypeScript execution for Node.js.
- **esbuild**: Fast JavaScript bundler.