# 🚀 Quick Start Guide

## Prerequisites
- Docker and Docker Compose installed

## Steps

1. **Start the system:**
   ```bash
   docker-compose up -d
   ```

2. **Wait for services to be ready** (about 30 seconds)

3. **Access the API:**
   - API Base: http://localhost:3000
   - Swagger Docs: http://localhost:3000/api-docs
   - Health Check: http://localhost:3000/health

## Test the API

### 1. Create a User
```bash
curl -X POST http://localhost:3000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "alice@example.com",
    "password": "password123",
    "name": "Alice"
  }'
```

Save the `token` from the response.

### 2. Create Another User
```bash
curl -X POST http://localhost:3000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "bob@example.com",
    "password": "password123",
    "name": "Bob"
  }'
```

Save Bob's `token` and `user.id`.

### 3. Create a Group (as Alice)
```bash
curl -X POST http://localhost:3000/groups \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ALICE_TOKEN" \
  -d '{
    "name": "Trip to Paris",
    "description": "Summer vacation"
  }'
```

Save the `group.id` from the response.

### 4. Add Bob to the Group (as Alice)
```bash
curl -X POST http://localhost:3000/groups/GROUP_ID/members \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ALICE_TOKEN" \
  -d '{
    "userId": BOB_USER_ID
  }'
```

### 5. Create an Expense (as Alice)
```bash
curl -X POST http://localhost:3000/groups/GROUP_ID/expenses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ALICE_TOKEN" \
  -d '{
    "amount": 100.00,
    "description": "Dinner",
    "splitType": "equal",
    "splits": [
      {"userId": ALICE_USER_ID},
      {"userId": BOB_USER_ID}
    ]
  }'
```

### 6. Check Balances
```bash
curl -X GET http://localhost:3000/groups/GROUP_ID/balances \
  -H "Authorization: Bearer YOUR_ALICE_TOKEN"
```

You should see that Bob owes Alice $50.

### 7. Create a Settlement (Bob pays Alice)
```bash
curl -X POST http://localhost:3000/settlements \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_BOB_TOKEN" \
  -d '{
    "groupId": GROUP_ID,
    "paidTo": ALICE_USER_ID,
    "amount": 50.00,
    "description": "Settled dinner"
  }'
```

### 8. Check Balances Again
The balance should now be $0.

## Using Swagger UI

1. Go to http://localhost:3000/api-docs
2. Click "Authorize" button
3. Enter your JWT token (from signup/login)
4. Test endpoints directly from the UI

## Stop the System

```bash
docker-compose down
```

## View Logs

```bash
docker-compose logs -f app
```

