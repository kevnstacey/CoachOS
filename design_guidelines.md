# CoachOS Design Guidelines

## Design Approach

**Selected Framework: Material Design 3 Principles**

**Rationale:** CoachOS is a dual-interface productivity platform requiring efficient information hierarchy for coaches (data-heavy dashboard) and supportive, encouraging experience for clients (simplified portal). Material Design 3 excels at:
- Data-dense layouts with clear visual hierarchy
- Structured component patterns for forms, tables, and dashboards
- Adaptive layouts that work across coach power-user and client casual-user contexts
- Strong accessibility foundation critical for professional software

## Typography System

**Font Stack:**
- Primary: Inter (via Google Fonts) - Clean, highly legible for data and long-form content
- Monospace: JetBrains Mono (for any code snippets or technical content)

**Hierarchy:**
- Display (Coach Dashboard Headers): text-4xl, font-bold, tracking-tight
- Page Titles: text-3xl, font-semibold
- Section Headers: text-2xl, font-semibold
- Card/Component Headers: text-lg, font-semibold
- Body Text: text-base, font-normal, leading-relaxed
- Secondary/Meta Text: text-sm, font-medium
- Caption/Helper Text: text-xs, font-normal

## Layout System

**Spacing Primitives:** Use Tailwind units of **2, 4, 6, 8, 12, 16** for consistent rhythm
- Component padding: p-4, p-6, p-8
- Section spacing: space-y-6, space-y-8
- Grid gaps: gap-4, gap-6
- Margins: m-4, m-6, m-8

**Container Strategy:**
- Coach Dashboard: Full-width sidebar (w-64) + main content area (max-w-7xl)
- Client Portal: Centered content (max-w-4xl) for focused experience
- Cards/Panels: Consistent rounded-lg with shadow-sm elevation

## Core Layouts

### Coach Dashboard Layout
- **Sidebar Navigation** (w-64, fixed): Logo, client roster search, navigation menu, settings at bottom
- **Top Bar** (h-16, sticky): Current client name, quick actions, notification bell, profile menu
- **Main Content Area**: Tabbed interface with generous whitespace between sections
- **Client Roster**: Grid of cards (grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6) with client photo, name, last activity

### Client Portal Layout
- **Top Navigation Bar**: Simple horizontal nav with logo, main menu items, profile
- **Dashboard**: Hero stats section (check-in streak, goals progress) using grid-cols-2 md:grid-cols-4
- **Content Sections**: Single column (max-w-3xl mx-auto) for focused task completion

## Component Library

### Navigation
- **Coach Sidebar:** Vertical nav with icon + label, hover states with subtle background shift
- **Client Top Nav:** Horizontal menu bar with underline indicator for active section
- **Breadcrumbs:** For nested coach views (Client Detail > Session Prep)

### Cards & Panels
- **Client Card:** Rounded-lg, p-6, shadow-sm with client photo (h-16 w-16 rounded-full), name (text-lg font-semibold), status badge, last activity
- **Dashboard Stat Card:** Rounded-xl, p-6, featuring large number (text-4xl font-bold), label below, optional icon
- **Goal Card:** Compact design with checkbox, goal text, progress bar, due date badge
- **Message Card:** Avatar + sender name + timestamp header, message content with rich text rendering

### Forms
- **Input Fields:** Consistent h-12, rounded-md, px-4, with floating labels or top-aligned labels (text-sm font-medium)
- **Text Areas:** min-h-32 for messages/notes, rounded-md, p-4
- **Select Dropdowns:** Match input height, with chevron icon indicator
- **Buttons:** 
  - Primary: h-12, px-6, rounded-md, font-semibold
  - Secondary: h-10, px-4, rounded-md, font-medium
  - Icon buttons: h-10 w-10, rounded-md for compact actions

### Data Display
- **Tables:** Clean rows with subtle dividers, hover states on rows, sortable column headers
- **Progress Rings:** (for client goals) Circular SVG progress indicators, 120px diameter
- **Charts:** Use Recharts library - line charts for check-in trends, bar charts for goal completion
- **Lists:** Divided lists with py-4 per item, subtle borders between

### Modals & Overlays
- **Modal:** Centered overlay with backdrop blur, rounded-xl, max-w-2xl, p-8
- **Slide-over Panel:** (for AI chat) Fixed right side, w-96, h-full, slide-in animation
- **Toasts/Notifications:** Top-right corner, rounded-lg, p-4, auto-dismiss after 5s

### AI Chat Interface
- **Chat Container:** Slide-over panel or embedded section, h-full flex flex-col
- **Message Bubbles:** Coach/AI messages align-left in rounded-2xl bubbles (max-w-md), user messages align-right
- **Input Area:** Sticky bottom, h-16, with text input and send button, optional voice button

### Specialized Components
- **Session Prep View:** Two-column layout (lg:grid-cols-2) - AI insights left, session notes right
- **Goal Progress Visualization:** Horizontal progress bars with percentage labels, color-coded by status
- **Check-in Calendar:** Calendar grid showing mood indicators per day
- **Onboarding Wizard:** Step indicator at top, centered form cards, prev/next navigation at bottom

## Images

**Hero Section:** Client Portal dashboard features a supportive hero image (h-64 md:h-80) showing abstract coaching/growth concept (climbing, journey, achievement). Use subtle overlay for text contrast.

**Empty States:** Illustrative SVG graphics for empty goal lists, no messages yet, etc. - friendly and encouraging tone

**Client Photos:** Circular avatars throughout (h-12 w-12 for compact views, h-16 w-16 for prominent displays)

**Knowledge Base Articles:** Feature images at top of articles (aspect-video, rounded-lg)

## Responsive Behavior

- **Mobile First:** Stack all multi-column layouts to single column on mobile
- **Breakpoints:** 
  - sm: 640px (mobile landscape)
  - md: 768px (tablet)
  - lg: 1024px (desktop)
- **Coach Dashboard Mobile:** Hide sidebar by default, accessible via hamburger menu
- **Touch Targets:** All interactive elements minimum 44px height for mobile usability

## Animation Principles

**Use Sparingly - Functional Only:**
- **Page Transitions:** Simple fade-in (duration-200) for content changes
- **Modal Entry:** Scale and fade (transition-all duration-300 ease-out)
- **Success States:** Brief scale pulse on goal completion, check-in submission
- **Loading States:** Subtle skeleton loaders, spinner for async operations
- **NO decorative animations** - keep interface calm and professional

## Accessibility Standards

- All interactive elements have focus states with visible outline (ring-2 ring-offset-2)
- Form inputs have associated labels (not just placeholders)
- Sufficient contrast ratios for all text
- Keyboard navigation support throughout
- ARIA labels for icon-only buttons
- Screen reader announcements for dynamic content updates