# SlotSwapper - Setup Guide

## Quick Start with Docker (Recommended)

The easiest way to run SlotSwapper is using Docker Compose:

```bash
# From the project root directory
docker-compose up --build
```

This will:
- Start MongoDB on port 27017
- Start the backend API on port 5000
- Start the frontend on port 3000

Access the application at `http://localhost:3000`

## Manual Setup

### Prerequisites
- Node.js 18+ 
- MongoDB 5.0+

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Copy environment file:
```bash
copy .env.example .env
```

4. Edit `.env` and update MongoDB connection string if needed

5. Start the backend:
```bash
npm run dev
```

Backend will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Copy environment file:
```bash
copy .env.example .env
```

4. Start the frontend:
```bash
npm start
```

Frontend will run on `http://localhost:3000`

## Testing the Application

### 1. Create Two User Accounts

- Open `http://localhost:3000`
- Sign up as User A (e.g., alice@example.com)
- Logout and sign up as User B (e.g., bob@example.com)

### 2. Create Events

**As User A:**
- Go to Dashboard
- Create an event (e.g., "Team Meeting" on Tuesday 10:00-11:00 AM)
- Click "Make Swappable" to mark it as swappable

**As User B:**
- Create an event (e.g., "Focus Block" on Wednesday 2:00-3:00 PM)
- Mark it as swappable

### 3. Request a Swap

**As User A:**
- Go to Marketplace
- You should see User B's "Focus Block" event
- Click "Request Swap"
- Select your "Team Meeting" event to offer

### 4. Respond to Swap

**As User B:**
- Go to Requests
- You should see User A's swap request in "Incoming Requests"
- Click "Accept" to complete the swap

### 5. Verify the Swap

Both users should now see their calendars updated:
- User A now has the "Focus Block" event
- User B now has the "Team Meeting" event

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Login

### Events  
- `GET /api/events` - Get user's events
- `POST /api/events` - Create event
- `PATCH /api/events/:id` - Update event
- `DELETE /api/events/:id` - Delete event

### Swapping
- `GET /api/swappable-slots` - Get available slots
- `POST /api/swap-request` - Create swap request
  - Body: `{ "mySlotId": "...", "theirSlotId": "..." }`
- `POST /api/swap-response/:requestId` - Accept/reject swap
  - Body: `{ "accept": true/false }`
- `GET /api/swap-requests` - Get user's requests



## Key Features Implemented

✅ **User Authentication**
- JWT-based authentication
- Signup and login endpoints
- Protected routes

✅ **Calendar Management**
- Create, read, update, delete events
- Mark events as BUSY, SWAPPABLE, or SWAP_PENDING
- Time validation

✅ **Swap Logic** (The Core Feature)
- Browse swappable slots from other users
- Create swap requests with validation
- Accept/reject swap requests
- Atomic slot ownership transfer using MongoDB transactions
- Automatic status updates (SWAPPABLE → SWAP_PENDING → BUSY)

✅ **Frontend UI**
- Responsive design
- Real-time state updates after swaps
- Separate views for calendar, marketplace, and requests
- Modal-based event creation
- Inline status toggling

✅ **Docker Support**
- Complete docker-compose setup
- One-command deployment
- Isolated services

## Important Notes

### Swap Transaction Logic

The swap logic in `swapController.ts` is the most critical part:

1. **Creating a Swap Request:**
   - Validates both slots exist and are SWAPPABLE
   - Creates SwapRequest record
   - Updates both slots to SWAP_PENDING
   - Uses MongoDB transactions for atomicity

2. **Accepting a Swap:**
   - Swaps the `userId` (owner) of both events
   - Sets both events back to BUSY status
   - Marks SwapRequest as ACCEPTED

3. **Rejecting a Swap:**
   - Sets both events back to SWAPPABLE
   - Marks SwapRequest as REJECTED

### Security Considerations

- JWT tokens expire after 7 days
- Passwords are hashed with bcrypt
- All swap endpoints verify ownership
- Transactions prevent race conditions

## Troubleshooting

### MongoDB Connection Issues
If you see connection errors:
```bash
# Make sure MongoDB is running
# For Docker: check docker-compose logs
docker-compose logs mongodb

# For local MongoDB: start the service
net start MongoDB
```

### Port Already in Use
If ports 3000, 5000, or 27017 are in use:
- Update `docker-compose.yml` to use different ports
- Or stop conflicting services

### Dependencies Not Installing
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

