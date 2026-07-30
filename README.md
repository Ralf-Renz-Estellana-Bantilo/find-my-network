# FindMyNetwork

A production-ready, mobile-first Progressive Web Application for real-time location sharing — inspired by Google Maps location sharing, Apple Find My, and Life360.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS (Kinetic Material design system), Framer Motion |
| UI | shadcn/ui, Radix UI, Lucide Icons |
| Maps | Google Maps JavaScript API (`@react-google-maps/api`) |
| Auth | NextAuth.js v5 — Google OAuth only |
| Database | PostgreSQL + Prisma ORM |
| Real-time | Socket.IO |
| State | Zustand (client) + TanStack Query (server) |
| Forms | React Hook Form + Zod |
| PWA | next-pwa |

---

## Quick Start

### 1. Prerequisites

- Node.js 20+
- PostgreSQL 14+ (or Docker)
- Google Cloud Platform account (Maps + OAuth)

### 2. Clone & install

```bash
git clone <your-repo>
cd findmynetwork
npm install
```

### 3. Environment

```bash
cp .env.example .env
```

Fill in `.env`:

| Variable | Where to get it |
|----------|----------------|
| `DATABASE_URL` | Your PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Run `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID` | [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials |
| `GOOGLE_CLIENT_SECRET` | Same as above |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Cloud Console → Maps JavaScript API |

**Enable these Google APIs:**
- Maps JavaScript API
- Places API
- Geocoding API
- Directions API

**Set OAuth redirect URI:**
- `http://localhost:2026/api/auth/callback/google` (development)
- `https://yourdomain.com/api/auth/callback/google` (production)

### 4. Database

```bash
# Push schema to database
npm run db:push

# Or run migrations
npm run db:migrate

# Seed with demo data (4 users, 2 groups)
npm run db:seed

# Open Prisma Studio
npm run db:studio
```

### 5. Generate PWA icons

```bash
node scripts/generate-icons.mjs
```

### 6. Run development server

In two terminal windows:

**Terminal 1 — Next.js app:**
```bash
npm run dev
```

**Terminal 2 — Socket.IO server:**
```bash
npx tsx server/socket.ts
```

Open [http://localhost:2026](http://localhost:2026)

---

## Docker (Production)

```bash
# Copy and fill env vars
cp .env.example .env

# Build and run all services
docker-compose up --build
```

Services started:
- `app` on port 2026
- `socket-server` on port 8888
- `db` PostgreSQL on port 5432

---

## Deploy to Vercel

```bash
npm install -g vercel
vercel deploy
```

Set all environment variables in the Vercel dashboard. For the Socket.IO server, deploy it separately to Railway or Render:

```bash
# Railway
railway up --service socket
```

---

## Project Structure

```
findmynetwork/
├── app/
│   ├── (auth)/login/        # Google OAuth login page
│   ├── (dashboard)/         # Protected app pages
│   │   ├── page.tsx         # Home dashboard
│   │   ├── groups/          # Groups list, create, join, detail
│   │   ├── map/             # Full-screen Google Map
│   │   ├── profile/         # Profile & settings
│   │   └── notifications/   # Notification inbox
│   ├── invite/[code]/       # Group invite acceptance
│   ├── onboarding/          # Permission onboarding flow
│   ├── api/                 # REST API route handlers
│   │   ├── auth/            # NextAuth endpoints
│   │   ├── groups/          # CRUD + members + invites
│   │   ├── location/        # Update, history, members
│   │   ├── pins/            # Location pins
│   │   ├── notifications/   # Notifications
│   │   ├── invite/          # Invite code resolution
│   │   ├── search/          # Global search
│   │   └── user/            # Profile, settings
│   ├── globals.css          # Design tokens + utilities
│   ├── layout.tsx           # Root layout with providers
│   └── manifest.ts          # PWA manifest
│
├── components/
│   ├── ui/                  # Primitive UI components (button, card, etc.)
│   ├── layout/              # BottomNav, AppHeader, MobileLayout
│   ├── shared/              # UserAvatar, EmptyState, Skeletons
│   ├── groups/              # GroupCard, CreateGroupForm, InviteShare
│   └── home/                # ActivityFeed, QuickActions
│
├── features/                # (reserved for future feature modules)
├── hooks/                   # use-socket, use-geolocation, use-groups, use-notifications
├── lib/                     # auth, prisma, socket-server, utils
├── services/                # (reserved for service abstractions)
├── store/                   # Zustand: auth, groups, location, map, notifications, settings
├── types/                   # Shared TypeScript types
├── prisma/
│   ├── schema.prisma        # Full database schema
│   └── seed.ts              # Demo data seeder
├── server/
│   └── socket.ts            # Standalone Socket.IO server
├── public/
│   └── icons/               # PWA icons (generate with scripts/generate-icons.mjs)
├── Dockerfile
├── Dockerfile.socket
└── docker-compose.yml
```

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/groups` | List user's groups |
| POST | `/api/groups` | Create group |
| GET | `/api/groups/:id` | Get group details |
| PATCH | `/api/groups/:id` | Update group (owner/mod) |
| DELETE | `/api/groups/:id` | Delete group (owner) |
| GET | `/api/groups/:id/members` | List members |
| PATCH | `/api/groups/:id/members` | Update member role |
| DELETE | `/api/groups/:id/members?userId=` | Remove member |
| POST | `/api/groups/:id/join` | Join group directly |
| GET | `/api/groups/:id/invite` | Get active invite |
| POST | `/api/groups/:id/invite` | Rotate invite link |
| GET | `/api/invite/:code` | Validate invite code |
| POST | `/api/invite/:code` | Accept invite, join group |
| POST | `/api/location/update` | Update own location |
| GET | `/api/location/history` | Get location history |
| GET | `/api/location/members?groupId=` | Get member locations |
| GET | `/api/pins` | List pins |
| POST | `/api/pins` | Create pin |
| DELETE | `/api/pins/:id` | Delete pin |
| GET | `/api/notifications` | List notifications |
| PATCH | `/api/notifications/:id/read` | Mark read |
| PATCH | `/api/notifications/read-all` | Mark all read |
| DELETE | `/api/notifications` | Clear all |
| GET | `/api/user/profile` | Get profile |
| GET/PATCH | `/api/user/settings` | Get/update settings |
| GET | `/api/search?q=` | Search groups, members, pins |

---

## Real-time Architecture

```
User moves
    │
    ▼
useGeolocation (watchPosition)
    │
    ▼
useSocket → emit 'location:send' with coordinates + groupIds
    │
    ▼
Socket.IO Server
    │  ├── Save to LocationHistory (Prisma)
    │  └── Broadcast 'location:update' to group:${groupId} rooms
    │
    ▼
All connected clients in the group
    │
    ▼
useLocationStore → updateMemberLocation(data)
    │
    ▼
Google Maps markers re-render with new position
```

---

## Socket.IO Events

**Client → Server:**
- `location:send` — broadcast location update to groups
- `group:join` — subscribe to a group room
- `group:leave` — unsubscribe from group room
- `sos:send` — broadcast SOS alert

**Server → Client:**
- `location:update` — member moved
- `member:online` / `member:offline` — presence change
- `member:joined` / `member:left` — group membership change
- `pin:added` / `pin:removed` — pin updates
- `notification:new` — new notification
- `sos:alert` — SOS received

---

## Design System

Based on **Kinetic Material** — Material 3 with glassmorphic accents.

| Token | Value |
|-------|-------|
| Primary | `#0058bd` (Google Blue) |
| Secondary | `#006e2c` (Maps Green) |
| Tertiary | `#b51b15` (Alert Coral) |
| Surface | `#fcf9f8` |
| Font | Inter |
| Radius | sm=4px, DEFAULT=8px, md=12px, lg=16px, xl=24px |

---

## License

MIT
