# SlotSwapper 

> A peer-to-peer time-slot scheduling application where users can swap calendar event time slots with each other.

---

##  Table of Contents
- [Project Overview](#-project-overview)
- [Design Choices](#-design-choices)
- [Setup Instructions](#-setup-instructions)
- [API Endpoints](#-api-endpoints)
- [Usage Guide](#-usage-guide)
- [Assumptions & Challenges](#-assumptions--challenges)
- [Technology Stack](#-technology-stack)

---

##  Project Overview

**SlotSwapper** is a full-stack web application that enables users to exchange calendar time slots while keeping their original event details. 

### Key Concept
Instead of swapping entire events, users swap **only the dates and times**:
- **Ramesh** has "Doctor Appointment" on **Tuesday 10 AM - 11 AM**
- **Rohan** has "Gym Session" on **Wednesday 2 PM - 3 PM**
- Ramesh requests swap → Rohan accepts
- **Result:**
  - Ramesh keeps "Doctor Appointment" but now on **Wednesday 2 PM - 3 PM**
  - Rohan keeps "Gym Session" but now on **Tuesday 10 AM - 11 AM**

### Core Features
-  Secure user authentication with JWT
-  Personal calendar management (CRUD operations)
-  Browse other users' swappable time slots
-  Send/receive swap requests
-  **Date-only swapping** - Events remain with original owners
-  **Stay swappable** - Events remain swappable after swap for revert or additional swaps
-  Transaction-safe swap operations using MongoDB transactions
-  Responsive UI with Tailwind CSS

---

##  Design Choices

### 1. **Date-Only Swapping (Not Event Ownership)**
**Choice:** When a swap is accepted, only `startTime` and `endTime` are exchanged between events.

**Rationale:**
- Users want to change *when* they do things, not *what* they do
- Maintains event context (titles, personal notes)
- More intuitive UX - "I want my meeting at a different time"

### 2. **Events Stay SWAPPABLE After Swap**
**Choice:** Events remain in `SWAPPABLE` status after a successful swap.

**Rationale:**
- Users can revert swaps (by swapping back)
- Users can make multiple sequential swaps to find ideal time
- More flexible than locking events as `BUSY` post-swap

### 3. **MongoDB Transactions for Atomic Swaps**
**Choice:** Use MongoDB sessions and transactions for all swap operations.

**Rationale:**
- Prevents partial swaps if errors occur
- Ensures data consistency across multiple document updates
- Critical for financial-grade swap integrity

### 4. **Vite + React + Tailwind for Frontend**
**Choice:** Modern build tooling with utility-first CSS.

**Rationale:**
- Vite: Fast HMR, better DX than CRA
- Tailwind: Rapid UI development, responsive design out-of-the-box
- TypeScript: Type safety across full stack

### 5. **JWT Token in localStorage**
**Choice:** Store auth token in localStorage (not httpOnly cookies).

**Rationale:**
- Simpler CORS handling for separate backend/frontend servers
- Suitable for local development and portfolio demonstration
- *(Production consideration: httpOnly cookies are more secure)*

---

##  Setup Instructions

### Prerequisites
- **Node.js** v18 or higher
- **npm** v9 or higher
- **MongoDB Atlas** account (free tier works)
- **PowerShell** (Windows) or **Bash** (Mac/Linux)

### Step 1: Clone the Repository
```bash
git clone <your-repo-url>
cd slotswapper
```

### Step 2: Backend Setup

#### 2.1 Install Dependencies
```bash
cd backend
npm install
```

#### 2.2 Configure Environment Variables
Create a `.env` file in the `backend/` directory:

```env
# MongoDB Atlas Connection
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/slotswapper?retryWrites=true&w=majority

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Server Configuration
PORT=5000
NODE_ENV=development

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173

# Backend URL (for reference)
BACKEND_URL=http://localhost:5000
```

**Important Notes:**
- Replace `username:password` with your MongoDB Atlas credentials
- If your password contains special characters (like `@`, `#`, `%`), URL-encode them:
  - `@` becomes `%40`
  - `#` becomes `%23`
  - Example: `p@ssw0rd` → `p%40ssw0rd`
- Generate a strong JWT secret (e.g., `openssl rand -base64 32`)

#### 2.3 Start Backend Server
```bash
npm run dev
```

**Expected Output:**
```
[nodemon] starting `ts-node src/server.ts`
Server running on port 5000
MongoDB connected successfully
```

**Troubleshooting:**
- **Port 5000 already in use:**
  ```powershell
  # Find process using port 5000
  netstat -aon | findstr :5000
  
  # Kill the process (replace <PID> with the process ID)
  taskkill /PID <PID> /F
  ```
- **MongoDB connection error:** Verify your `MONGODB_URI` and network access in MongoDB Atlas (whitelist your IP: `0.0.0.0/0` for testing)

---

### Step 3: Frontend Setup

#### 3.1 Install Dependencies
Open a **new terminal** and run:
```bash
cd front-end
npm install
```

#### 3.2 Configure Environment Variables
Create a `.env` file in the `front-end/` directory:

```env
# Backend API URL
VITE_API_URL=http://localhost:5000/api

# Frontend URL (for reference)
VITE_FRONTEND_URL=http://localhost:5173
```

#### 3.3 Start Frontend Development Server
```bash
npm run dev
```

**Expected Output:**
```
VITE v5.x.x  ready in XXX ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

---

### Step 4: Access the Application

1. Open your browser and navigate to: **http://localhost:5173**
2. You should see the SlotSwapper login page
3. Create two accounts to test swapping functionality

---

##  API Endpoints

### Base URL
```
http://localhost:5000/api
```

### Authentication Endpoints

#### 1. **Sign Up**
```http
POST /auth/signup
Content-Type: application/json

{
  "name": "Alice Smith",
  "email": "alice@example.com",
  "password": "securePassword123"
}
```

**Response (201):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "673b8f9e123abc456def7890",
    "name": "Alice Smith",
    "email": "alice@example.com"
  }
}
```

---

#### 2. **Login**
```http
POST /auth/login
Content-Type: application/json

{
  "email": "alice@example.com",
  "password": "securePassword123"
}
```

**Response (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "_id": "673b8f9e123abc456def7890",
    "name": "Alice Smith",
    "email": "alice@example.com"
  }
}
```

---

### Event Endpoints
*All event endpoints require authentication. Include the token in the Authorization header.*

#### 3. **Get All Events (Current User)**
```http
GET /events
Authorization: Bearer <your-jwt-token>
```

**Response (200):**
```json
[
  {
    "_id": "673b9012345abc678def9012",
    "title": "Team Meeting",
    "startTime": "2025-11-10T10:00:00.000Z",
    "endTime": "2025-11-10T11:00:00.000Z",
    "status": "SWAPPABLE",
    "userId": "673b8f9e123abc456def7890",
    "createdAt": "2025-11-06T08:30:00.000Z"
  }
]
```

---

#### 4. **Create Event**
```http
POST /events
Authorization: Bearer <your-jwt-token>
Content-Type: application/json

{
  "title": "Doctor Appointment",
  "startTime": "2025-11-12T14:00:00.000Z",
  "endTime": "2025-11-12T15:00:00.000Z",
  "status": "SWAPPABLE"
}
```

**Notes:**
- `status` is optional (defaults to `BUSY`)
- Valid statuses: `BUSY`, `SWAPPABLE`
- Times must be in ISO 8601 format
- `endTime` must be after `startTime`

**Response (201):**
```json
{
  "_id": "673b9123abc456def789abcd",
  "title": "Doctor Appointment",
  "startTime": "2025-11-12T14:00:00.000Z",
  "endTime": "2025-11-12T15:00:00.000Z",
  "status": "SWAPPABLE",
  "userId": "673b8f9e123abc456def7890",
  "createdAt": "2025-11-06T10:15:00.000Z"
}
```

---

#### 5. **Update Event**
```http
PATCH /events/:eventId
Authorization: Bearer <your-jwt-token>
Content-Type: application/json

{
  "status": "BUSY"
}
```

**Notes:**
- Can update `title`, `startTime`, `endTime`, or `status`
- Cannot modify events with `SWAP_PENDING` status
- All fields are optional

**Response (200):**
```json
{
  "_id": "673b9123abc456def789abcd",
  "title": "Doctor Appointment",
  "startTime": "2025-11-12T14:00:00.000Z",
  "endTime": "2025-11-12T15:00:00.000Z",
  "status": "BUSY",
  "userId": "673b8f9e123abc456def7890",
  "createdAt": "2025-11-06T10:15:00.000Z"
}
```

---

#### 6. **Delete Event**
```http
DELETE /events/:eventId
Authorization: Bearer <your-jwt-token>
```

**Notes:**
- Cannot delete events with `SWAP_PENDING` status

**Response (200):**
```json
{
  "message": "Event deleted successfully"
}
```

---

### Swap Endpoints

#### 7. **Get Swappable Slots (Marketplace)**
```http
GET /swappable-slots
Authorization: Bearer <your-jwt-token>
```

**Notes:**
- Returns all `SWAPPABLE` events from **other users** (not your own)
- Results are populated with user info

**Response (200):**
```json
[
  {
    "_id": "673b9234def567abc890efab",
    "title": "Gym Session",
    "startTime": "2025-11-15T18:00:00.000Z",
    "endTime": "2025-11-15T19:00:00.000Z",
    "status": "SWAPPABLE",
    "userId": {
      "_id": "673b8fff456def789abc0123",
      "name": "Bob Johnson",
      "email": "bob@example.com"
    },
    "createdAt": "2025-11-06T09:00:00.000Z"
  }
]
```

---

#### 8. **Create Swap Request**
```http
POST /swap-request
Authorization: Bearer <your-jwt-token>
Content-Type: application/json

{
  "mySlotId": "673b9123abc456def789abcd",
  "theirSlotId": "673b9234def567abc890efab"
}
```

**Notes:**
- Both events must have `SWAPPABLE` status
- Cannot swap with yourself
- Both events will be set to `SWAP_PENDING` until response

**Response (201):**
```json
{
  "_id": "673b9345fab678cde901bcde",
  "requesterId": {
    "_id": "673b8f9e123abc456def7890",
    "name": "Alice Smith",
    "email": "alice@example.com"
  },
  "requesterSlotId": {
    "_id": "673b9123abc456def789abcd",
    "title": "Doctor Appointment",
    "startTime": "2025-11-12T14:00:00.000Z",
    "endTime": "2025-11-12T15:00:00.000Z"
  },
  "targetUserId": {
    "_id": "673b8fff456def789abc0123",
    "name": "Bob Johnson",
    "email": "bob@example.com"
  },
  "targetSlotId": {
    "_id": "673b9234def567abc890efab",
    "title": "Gym Session",
    "startTime": "2025-11-15T18:00:00.000Z",
    "endTime": "2025-11-15T19:00:00.000Z"
  },
  "status": "PENDING",
  "createdAt": "2025-11-06T11:00:00.000Z"
}
```

---

#### 9. **Respond to Swap Request**
```http
POST /swap-response/:requestId
Authorization: Bearer <your-jwt-token>
Content-Type: application/json

{
  "accept": true
}
```

**Notes:**
- Only the target user (recipient) can respond
- `accept: true` → Swaps the time slots, both events stay `SWAPPABLE`
- `accept: false` → Rejects request, both events return to `SWAPPABLE`

**Response (200) - Accepted:**
```json
{
  "_id": "673b9345fab678cde901bcde",
  "requesterId": { ... },
  "requesterSlotId": {
    "_id": "673b9123abc456def789abcd",
    "title": "Doctor Appointment",
    "startTime": "2025-11-15T18:00:00.000Z",  // ← Time swapped!
    "endTime": "2025-11-15T19:00:00.000Z",
    "status": "SWAPPABLE"
  },
  "targetUserId": { ... },
  "targetSlotId": {
    "_id": "673b9234def567abc890efab",
    "title": "Gym Session",
    "startTime": "2025-11-12T14:00:00.000Z",  // ← Time swapped!
    "endTime": "2025-11-12T15:00:00.000Z",
    "status": "SWAPPABLE"
  },
  "status": "ACCEPTED",
  "updatedAt": "2025-11-06T11:05:00.000Z"
}
```

---

#### 10. **Get Swap Requests**
```http
GET /swap-requests
Authorization: Bearer <your-jwt-token>
```

**Notes:**
- Returns both incoming (where you're the target) and outgoing (where you're the requester) pending requests

**Response (200):**
```json
{
  "incoming": [
    {
      "_id": "673b9456cde789fab012cdef",
      "requesterId": {
        "_id": "673b9000789abc123def4567",
        "name": "Charlie Brown",
        "email": "charlie@example.com"
      },
      "requesterSlotId": { ... },
      "targetSlotId": { ... },
      "status": "PENDING",
      "createdAt": "2025-11-06T12:00:00.000Z"
    }
  ],
  "outgoing": [
    {
      "_id": "673b9345fab678cde901bcde",
      "targetUserId": {
        "_id": "673b8fff456def789abc0123",
        "name": "Bob Johnson",
        "email": "bob@example.com"
      },
      "requesterSlotId": { ... },
      "targetSlotId": { ... },
      "status": "PENDING",
      "createdAt": "2025-11-06T11:00:00.000Z"
    }
  ]
}
```

---

### Error Responses

All endpoints return standard error responses:

```json
{
  "error": "Error message describing what went wrong"
}
```

**Common HTTP Status Codes:**
- `400` - Bad Request (validation error, invalid data)
- `401` - Unauthorized (missing or invalid token)
- `403` - Forbidden (not authorized for this resource)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error (server-side error)

---

##  Usage Guide

### Testing the Full Swap Flow

1. **Create Two User Accounts**
   - Sign up as Alice (`alice@example.com`)
   - Sign up as Bob (`bob@example.com`)

2. **Alice Creates an Event**
   - Login as Alice
   - Create "Doctor Appointment" on Nov 12, 2PM-3PM
   - Mark it as SWAPPABLE

3. **Bob Creates an Event**
   - Login as Bob
   - Create "Gym Session" on Nov 15, 6PM-7PM
   - Mark it as SWAPPABLE

4. **Alice Requests a Swap**
   - Go to Marketplace
   - See Bob's "Gym Session"
   - Click "Request Swap" and select her "Doctor Appointment"

5. **Bob Accepts the Swap**
   - Go to Requests tab
   - See incoming request from Alice
   - Click "Accept"

6. **Verify the Swap**
   - **Alice's calendar:** "Doctor Appointment" now on Nov 15, 6PM-7PM (still SWAPPABLE)
   - **Bob's calendar:** "Gym Session" now on Nov 12, 2PM-3PM (still SWAPPABLE)

7. **Alice Can Swap Again**
   - Alice's event is still SWAPPABLE
   - She can swap with Charlie, or swap back with Bob to revert

---

##  Assumptions & Challenges

### Assumptions Made

1. **Single Timezone**
   - Assumed all users operate in the same timezone
   - Dates stored in UTC, displayed in browser's local time
   - *Future enhancement: Add timezone support per user*

2. **One Active Swap Per Slot**
   - A slot can only be involved in one pending swap request at a time
   - Status changes to `SWAP_PENDING` to prevent double-booking
   - *Alternative considered: Queue multiple requests - rejected for simplicity*

3. **No Recurring Events**
   - Each event is a single occurrence
   - No support for "every Tuesday at 2 PM" patterns
   - *Future enhancement: Add recurrence rules*

4. **Trust-Based System**
   - No verification that users actually attend swapped slots
   - No cancellation penalties
   - *Production consideration: Add reputation/rating system*

5. **Local Development Focus**
   - JWT in localStorage (not httpOnly cookies)
   - CORS configured for localhost
   - No rate limiting or advanced security measures
   - *Production: Implement proper security hardening*

---

### Challenges Faced & Solutions

#### 1. **Challenge: DateTime Format Mismatch**
**Problem:**
- Frontend `datetime-local` inputs return `"2025-11-06T14:30"` (no seconds/timezone)
- Backend Zod validation expects full ISO: `"2025-11-06T14:30:00.000Z"`
- Caused "invalid datetime" errors

**Solution:**
- Created `toIsoIfNeeded()` helper in frontend API service
- Converts datetime-local values to full ISO before sending
- Centralizes conversion in one place (DRY principle)

```typescript
function toIsoIfNeeded(value?: string): string | undefined {
  if (!value) return value;
  const d = new Date(value);
  return d.toISOString();  // "2025-11-06T14:30:00.000Z"
}
```

---

#### 2. **Challenge: MongoDB Transaction Complexity**
**Problem:**
- Swap involves updating 3 documents atomically (2 events + 1 swap request)
- Partial updates could leave system in inconsistent state
- Needed true ACID transactions

**Solution:**
- Implemented MongoDB sessions with explicit transactions
- Wrapped all swap logic in try-catch with rollback
- Used `.session(session)` on all queries within transaction

```typescript
const session = await mongoose.startSession();
session.startTransaction();
try {
  // ... all updates with .session(session)
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
} finally {
  session.endSession();
}
```

---

#### 3. **Challenge: Event Status State Machine**
**Problem:**
- Complex state transitions: BUSY ↔ SWAPPABLE ↔ SWAP_PENDING
- Need to prevent invalid transitions (e.g., can't delete SWAP_PENDING events)
- Business rules scattered across controllers

**Solution:**
- Documented state flow in comments
- Added validation guards in update/delete endpoints
- Centralized status checks before mutations

**Considered but rejected:**
- State machine library (overkill for 3 states)
- MongoDB schema enum validation (too rigid for business logic)

---

#### 4. **Challenge: Frontend Migration CRA → Vite**
**Problem:**
- Original Create React App had slow build times
- Needed modern tooling for Tailwind integration
- Migrating existing code without breaking functionality

**Solution:**
- Created fresh Vite project with React TypeScript template
- Systematically migrated components one-by-one
- Changed `REACT_APP_*` to `VITE_*` env variables
- Updated imports to use `import.meta.env`
- Converted TypeScript enums to const objects (Vite compatibility)

---

#### 5. **Challenge: MongoDB Atlas Connection with Special Characters**
**Problem:**
- Password contained `@` symbol
- MongoDB URI parser interpreted it as username/host delimiter
- Got `ENOTFOUND` DNS errors

**Solution:**
- URL-encoded special characters in password
- `@` → `%40`, `#` → `%23`, etc.
- Added documentation in setup instructions

```env
# Before (broken)
MONGODB_URI=mongodb+srv://user:p@ss@cluster.net/db

# After (working)
MONGODB_URI=mongodb+srv://user:p%40ss@cluster.net/db
```

---

#### 6. **Challenge: Port Conflicts During Development**
**Problem:**
- Backend port 5000 often occupied by other services
- Windows users don't have `lsof` or `kill` commands
- Needed cross-platform solution

**Solution:**
- Documented PowerShell commands for Windows users
- Provided alternatives (change PORT in .env)
- Added troubleshooting section in README

```powershell
netstat -aon | findstr :5000
taskkill /PID <PID> /F
```

---

##  Technology Stack

### Backend
- **Runtime:** Node.js v18+
- **Framework:** Express.js
- **Language:** TypeScript
- **Database:** MongoDB Atlas (Cloud)
- **ODM:** Mongoose
- **Authentication:** JWT (jsonwebtoken)
- **Validation:** Zod
- **Password Hashing:** bcryptjs
- **Dev Tools:** ts-node-dev, nodemon

### Frontend
- **Framework:** React 19
- **Build Tool:** Vite 5
- **Language:** TypeScript
- **Routing:** React Router v6
- **HTTP Client:** Axios
- **Styling:** Tailwind CSS v4
- **Date Formatting:** date-fns
- **State Management:** React Context API

### Development
- **Version Control:** Git
- **Package Manager:** npm
- **Code Editor:** VS Code 
- **API Testing:** Browser DevTools, Postman 


---

## Security Considerations

**Current Implementation (Development):**
- JWT in localStorage
- No rate limiting
- No HTTPS enforcement

**Production Recommendations:**
- Use httpOnly cookies for JWT
- Implement rate limiting (express-rate-limit)
- Restrict CORS to specific domains
- Enable HTTPS only
- Add input sanitization
- Implement CSRF protection
- Add security headers (helmet.js)
- Use environment-specific secrets

---


**Built with ❤️ by Aniket**  

