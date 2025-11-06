# SlotSwapper - API Testing Guide

This guide shows how to test the API endpoints using curl or any HTTP client.

## Setup

Start the backend server:
```bash
cd backend
npm run dev
```

Server runs on `http://localhost:5000`

## 1. Authentication

### Sign Up User A
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Alice\",\"email\":\"alice@example.com\",\"password\":\"password123\"}"
```

Response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "657abc...",
    "name": "Alice",
    "email": "alice@example.com"
  }
}
```

Save the token as `TOKEN_A`

### Sign Up User B
```bash
curl -X POST http://localhost:5000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Bob\",\"email\":\"bob@example.com\",\"password\":\"password123\"}"
```

Save the token as `TOKEN_B`

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"alice@example.com\",\"password\":\"password123\"}"
```

## 2. Event Management

### Create Event (Alice)
```bash
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN_A" \
  -d "{
    \"title\":\"Team Meeting\",
    \"startTime\":\"2025-11-12T10:00:00Z\",
    \"endTime\":\"2025-11-12T11:00:00Z\",
    \"status\":\"BUSY\"
  }"
```

Response:
```json
{
  "_id": "657def...",
  "title": "Team Meeting",
  "startTime": "2025-11-12T10:00:00.000Z",
  "endTime": "2025-11-12T11:00:00.000Z",
  "status": "BUSY",
  "userId": "657abc...",
  "createdAt": "2025-11-06T..."
}
```

Save the event ID as `EVENT_A_ID`

### Get All Events (Alice)
```bash
curl -X GET http://localhost:5000/api/events \
  -H "Authorization: Bearer $TOKEN_A"
```

### Update Event Status to SWAPPABLE (Alice)
```bash
curl -X PATCH http://localhost:5000/api/events/$EVENT_A_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN_A" \
  -d "{\"status\":\"SWAPPABLE\"}"
```

### Create Event (Bob)
```bash
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN_B" \
  -d "{
    \"title\":\"Focus Block\",
    \"startTime\":\"2025-11-13T14:00:00Z\",
    \"endTime\":\"2025-11-13T15:00:00Z\",
    \"status\":\"SWAPPABLE\"
  }"
```

Save the event ID as `EVENT_B_ID`

### Delete Event
```bash
curl -X DELETE http://localhost:5000/api/events/$EVENT_A_ID \
  -H "Authorization: Bearer $TOKEN_A"
```

## 3. Swap Operations

### Get Swappable Slots (Alice sees Bob's slots)
```bash
curl -X GET http://localhost:5000/api/swappable-slots \
  -H "Authorization: Bearer $TOKEN_A"
```

Response:
```json
[
  {
    "_id": "657def...",
    "title": "Focus Block",
    "startTime": "2025-11-13T14:00:00.000Z",
    "endTime": "2025-11-13T15:00:00.000Z",
    "status": "SWAPPABLE",
    "userId": {
      "_id": "657xyz...",
      "name": "Bob",
      "email": "bob@example.com"
    }
  }
]
```

### Create Swap Request (Alice requests Bob's slot)
```bash
curl -X POST http://localhost:5000/api/swap-request \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN_A" \
  -d "{
    \"mySlotId\":\"$EVENT_A_ID\",
    \"theirSlotId\":\"$EVENT_B_ID\"
  }"
```

Response:
```json
{
  "_id": "657swap...",
  "requesterId": { "name": "Alice", ... },
  "requesterSlotId": { "title": "Team Meeting", ... },
  "targetUserId": { "name": "Bob", ... },
  "targetSlotId": { "title": "Focus Block", ... },
  "status": "PENDING",
  "createdAt": "...",
  "updatedAt": "..."
}
```

Save the request ID as `SWAP_REQUEST_ID`

### Get Swap Requests (Bob checks incoming requests)
```bash
curl -X GET http://localhost:5000/api/swap-requests \
  -H "Authorization: Bearer $TOKEN_B"
```

Response:
```json
{
  "incoming": [
    {
      "_id": "657swap...",
      "requesterId": { "name": "Alice", ... },
      "requesterSlotId": { "title": "Team Meeting", ... },
      "targetSlotId": { "title": "Focus Block", ... },
      "status": "PENDING"
    }
  ],
  "outgoing": []
}
```

### Accept Swap Request (Bob accepts)
```bash
curl -X POST http://localhost:5000/api/swap-response/$SWAP_REQUEST_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN_B" \
  -d "{\"accept\":true}"
```

Response:
```json
{
  "_id": "657swap...",
  "status": "ACCEPTED",
  ...
}
```

After acceptance:
- Alice's event (Team Meeting) now belongs to Bob
- Bob's event (Focus Block) now belongs to Alice
- Both events are marked as BUSY

### Reject Swap Request (Alternative)
```bash
curl -X POST http://localhost:5000/api/swap-response/$SWAP_REQUEST_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN_B" \
  -d "{\"accept\":false}"
```

After rejection:
- Both events revert to SWAPPABLE
- SwapRequest is marked as REJECTED

## 4. Complete Test Flow

Here's a complete PowerShell script to test the entire flow:

```powershell
# Variables
$BASE_URL = "http://localhost:5000/api"

# 1. Sign up Alice
$responseA = Invoke-RestMethod -Uri "$BASE_URL/auth/signup" -Method Post -Body (@{
    name = "Alice"
    email = "alice@example.com"
    password = "password123"
} | ConvertTo-Json) -ContentType "application/json"

$TOKEN_A = $responseA.token
Write-Host "Alice signed up. Token: $TOKEN_A"

# 2. Sign up Bob
$responseB = Invoke-RestMethod -Uri "$BASE_URL/auth/signup" -Method Post -Body (@{
    name = "Bob"
    email = "bob@example.com"
    password = "password123"
} | ConvertTo-Json) -ContentType "application/json"

$TOKEN_B = $responseB.token
Write-Host "Bob signed up. Token: $TOKEN_B"

# 3. Alice creates a swappable event
$eventA = Invoke-RestMethod -Uri "$BASE_URL/events" -Method Post `
    -Headers @{ Authorization = "Bearer $TOKEN_A" } `
    -Body (@{
        title = "Team Meeting"
        startTime = "2025-11-12T10:00:00Z"
        endTime = "2025-11-12T11:00:00Z"
        status = "SWAPPABLE"
    } | ConvertTo-Json) -ContentType "application/json"

$EVENT_A_ID = $eventA._id
Write-Host "Alice created event: $EVENT_A_ID"

# 4. Bob creates a swappable event
$eventB = Invoke-RestMethod -Uri "$BASE_URL/events" -Method Post `
    -Headers @{ Authorization = "Bearer $TOKEN_B" } `
    -Body (@{
        title = "Focus Block"
        startTime = "2025-11-13T14:00:00Z"
        endTime = "2025-11-13T15:00:00Z"
        status = "SWAPPABLE"
    } | ConvertTo-Json) -ContentType "application/json"

$EVENT_B_ID = $eventB._id
Write-Host "Bob created event: $EVENT_B_ID"

# 5. Alice views swappable slots (should see Bob's event)
$swappableSlots = Invoke-RestMethod -Uri "$BASE_URL/swappable-slots" `
    -Headers @{ Authorization = "Bearer $TOKEN_A" }
Write-Host "Alice sees $($swappableSlots.Count) swappable slots"

# 6. Alice requests a swap
$swapRequest = Invoke-RestMethod -Uri "$BASE_URL/swap-request" -Method Post `
    -Headers @{ Authorization = "Bearer $TOKEN_A" } `
    -Body (@{
        mySlotId = $EVENT_A_ID
        theirSlotId = $EVENT_B_ID
    } | ConvertTo-Json) -ContentType "application/json"

$SWAP_REQUEST_ID = $swapRequest._id
Write-Host "Swap request created: $SWAP_REQUEST_ID"

# 7. Bob checks incoming requests
$requests = Invoke-RestMethod -Uri "$BASE_URL/swap-requests" `
    -Headers @{ Authorization = "Bearer $TOKEN_B" }
Write-Host "Bob has $($requests.incoming.Count) incoming requests"

# 8. Bob accepts the swap
$acceptedSwap = Invoke-RestMethod -Uri "$BASE_URL/swap-response/$SWAP_REQUEST_ID" -Method Post `
    -Headers @{ Authorization = "Bearer $TOKEN_B" } `
    -Body (@{ accept = $true } | ConvertTo-Json) -ContentType "application/json"

Write-Host "Swap status: $($acceptedSwap.status)"

# 9. Verify events were swapped
$aliceEvents = Invoke-RestMethod -Uri "$BASE_URL/events" `
    -Headers @{ Authorization = "Bearer $TOKEN_A" }
$bobEvents = Invoke-RestMethod -Uri "$BASE_URL/events" `
    -Headers @{ Authorization = "Bearer $TOKEN_B" }

Write-Host "Alice now has: $($aliceEvents[0].title)"
Write-Host "Bob now has: $($bobEvents[0].title)"
```

## 5. Error Cases to Test

### Invalid Token
```bash
curl -X GET http://localhost:5000/api/events \
  -H "Authorization: Bearer invalid_token"
```

Expected: 401 Unauthorized

### Swap with Non-existent Slot
```bash
curl -X POST http://localhost:5000/api/swap-request \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN_A" \
  -d "{
    \"mySlotId\":\"$EVENT_A_ID\",
    \"theirSlotId\":\"000000000000000000000000\"
  }"
```

Expected: 404 Not Found

### Swap with Own Slot
```bash
curl -X POST http://localhost:5000/api/swap-request \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN_A" \
  -d "{
    \"mySlotId\":\"$EVENT_A_ID\",
    \"theirSlotId\":\"$EVENT_A_ID\"
  }"
```

Expected: 400 Bad Request

### Respond to Someone Else's Request
```bash
curl -X POST http://localhost:5000/api/swap-response/$SWAP_REQUEST_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN_A" \
  -d "{\"accept\":true}"
```

Expected: 403 Forbidden (Alice can't respond to a request meant for Bob)

## 6. Health Check

```bash
curl -X GET http://localhost:5000/health
```

Expected:
```json
{
  "status": "ok",
  "timestamp": "2025-11-06T..."
}
```

## Notes

- All timestamps should be in ISO 8601 format
- Tokens expire after 7 days
- MongoDB transactions ensure atomic swaps
- SWAP_PENDING slots cannot be modified or deleted
- Only the target user can respond to a swap request
