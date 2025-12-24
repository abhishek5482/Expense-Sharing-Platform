# Swagger Request/Response Examples

The examples below mirror the current API behavior (controller + service layer) and default JSON envelope. Start by obtaining a JWT, then plug it into the Swagger "Authorize" dialog as `Bearer <token>`.

## How to authorize
1) POST `/auth/signup` (or `/auth/login` if you already have an account).
2) Copy the `data.token` value from the response.
3) In Swagger UI click **Authorize** → paste `Bearer <token>` → **Authorize**.

---
## Auth
### POST /auth/signup
**Body**
```json
{
  "email": "alex@example.com",
  "password": "Secret123",
  "name": "Alex Doe",
  "phone": "+1-555-111-2222"
}
```
**201 Response**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "user": {
      "id": 42,
      "email": "alex@example.com",
      "name": "Alex Doe",
      "phone": "+1-555-111-2222"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### POST /auth/login
**Body**
```json
{
  "email": "alex@example.com",
  "password": "Secret123"
}
```
**200 Response**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 42,
      "email": "alex@example.com",
      "name": "Alex Doe",
      "phone": "+1-555-111-2222"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### GET /auth/profile
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": {
    "id": 42,
    "email": "alex@example.com",
    "name": "Alex Doe",
    "phone": "+1-555-111-2222",
    "created_at": "2025-12-24T10:15:30.000Z"
  }
}
```

### PATCH /auth/profile
**Headers**: `Authorization: Bearer <token>`
**Body**
```json
{
  "name": "Alexandra Doe",
  "phone": "+1-555-333-4444"
}
```
**200 Response**
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "id": 42,
    "email": "alex@example.com",
    "name": "Alexandra Doe",
    "phone": "+1-555-333-4444",
    "created_at": "2025-12-24T10:15:30.000Z"
  }
}
```

---
## Groups
### POST /groups
**Headers**: `Authorization: Bearer <token>`
**Body**
```json
{
  "name": "Trip to NYC",
  "description": "New Year trip"
}
```
**201 Response**
```json
{
  "success": true,
  "message": "Group created successfully",
  "data": {
    "id": 7,
    "name": "Trip to NYC",
    "description": "New Year trip",
    "created_by": 42,
    "created_at": "2025-12-24T10:30:00.000Z",
    "updated_at": "2025-12-24T10:30:00.000Z",
    "creator_name": "Alexandra Doe",
    "members": [
      {
        "id": 15,
        "user_id": 42,
        "role": "owner",
        "joined_at": "2025-12-24T10:30:00.000Z",
        "name": "Alexandra Doe",
        "email": "alex@example.com"
      }
    ],
    "userRole": "owner"
  }
}
```

### GET /groups
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": [
    {
      "id": 7,
      "name": "Trip to NYC",
      "description": "New Year trip",
      "created_by": 42,
      "created_at": "2025-12-24T10:30:00.000Z",
      "updated_at": "2025-12-24T10:30:00.000Z",
      "role": "owner",
      "creator_name": "Alexandra Doe"
    }
  ]
}
```

### GET /groups/{groupId}
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": {
    "id": 7,
    "name": "Trip to NYC",
    "description": "New Year trip",
    "created_by": 42,
    "created_at": "2025-12-24T10:30:00.000Z",
    "updated_at": "2025-12-24T10:30:00.000Z",
    "creator_name": "Alexandra Doe",
    "members": [
      {
        "id": 15,
        "user_id": 42,
        "role": "owner",
        "joined_at": "2025-12-24T10:30:00.000Z",
        "name": "Alexandra Doe",
        "email": "alex@example.com"
      }
    ],
    "userRole": "owner"
  }
}
```

### POST /groups/{groupId}/members
**Headers**: `Authorization: Bearer <token>`
**Body**
```json
{
  "userId": 55
}
```
**200 Response** (returns the full group view)
```json
{
  "success": true,
  "message": "Member added successfully",
  "data": {
    "id": 7,
    "name": "Trip to NYC",
    "description": "New Year trip",
    "created_by": 42,
    "created_at": "2025-12-24T10:30:00.000Z",
    "updated_at": "2025-12-24T11:00:00.000Z",
    "creator_name": "Alexandra Doe",
    "members": [
      {
        "id": 15,
        "user_id": 42,
        "role": "owner",
        "joined_at": "2025-12-24T10:30:00.000Z",
        "name": "Alexandra Doe",
        "email": "alex@example.com"
      },
      {
        "id": 18,
        "user_id": 55,
        "role": "member",
        "joined_at": "2025-12-24T11:00:00.000Z",
        "name": "Sam Smith",
        "email": "sam@example.com"
      }
    ],
    "userRole": "owner"
  }
}
```

### DELETE /groups/{groupId}/members/{userId}
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": {
    "success": true,
    "message": "Member removed successfully"
  }
}
```

### POST /groups/{groupId}/leave
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": {
    "success": true,
    "message": "Left group successfully"
  }
}
```

---
## Expenses
### POST /groups/{groupId}/expenses
**Headers**: `Authorization: Bearer <token>`
**Body (equal split example)**
```json
{
  "amount": 120.00,
  "description": "Dinner",
  "splitType": "equal",
  "splits": [
    { "userId": 42 },
    { "userId": 55 },
    { "userId": 60 }
  ]
}
```
**201 Response**
```json
{
  "success": true,
  "message": "Expense created successfully",
  "data": {
    "id": 101,
    "group_id": 7,
    "paid_by": 42,
    "amount": 120,
    "description": "Dinner",
    "split_type": "equal",
    "created_at": "2025-12-24T12:00:00.000Z",
    "updated_at": "2025-12-24T12:00:00.000Z",
    "paid_by_name": "Alexandra Doe",
    "paid_by_email": "alex@example.com",
    "splits": [
      {
        "id": 300,
        "user_id": 42,
        "amount": 40,
        "percentage": null,
        "user_name": "Alexandra Doe",
        "user_email": "alex@example.com"
      },
      {
        "id": 301,
        "user_id": 55,
        "amount": 40,
        "percentage": null,
        "user_name": "Sam Smith",
        "user_email": "sam@example.com"
      },
      {
        "id": 302,
        "user_id": 60,
        "amount": 40,
        "percentage": null,
        "user_name": "Taylor Lee",
        "user_email": "taylor@example.com"
      }
    ]
  }
}
```

**Body (exact split example)**
```json
{
  "amount": 120.00,
  "description": "Groceries",
  "splitType": "exact",
  "splits": [
    { "userId": 42, "amount": 50 },
    { "userId": 55, "amount": 30 },
    { "userId": 60, "amount": 40 }
  ]
}
```

**Body (percentage split example)**
```json
{
  "amount": 200.00,
  "description": "Hotel",
  "splitType": "percentage",
  "splits": [
    { "userId": 42, "percentage": 50 },
    { "userId": 55, "percentage": 30 },
    { "userId": 60, "percentage": 20 }
  ]
}
```

### GET /groups/{groupId}/expenses
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": [
    {
      "id": 101,
      "group_id": 7,
      "paid_by": 42,
      "amount": 120,
      "description": "Dinner",
      "split_type": "equal",
      "created_at": "2025-12-24T12:00:00.000Z",
      "updated_at": "2025-12-24T12:00:00.000Z",
      "paid_by_name": "Alexandra Doe",
      "paid_by_email": "alex@example.com",
      "splits": [
        {
          "id": 300,
          "user_id": 42,
          "amount": 40,
          "percentage": null,
          "user_name": "Alexandra Doe",
          "user_email": "alex@example.com"
        },
        {
          "id": 301,
          "user_id": 55,
          "amount": 40,
          "percentage": null,
          "user_name": "Sam Smith",
          "user_email": "sam@example.com"
        },
        {
          "id": 302,
          "user_id": 60,
          "amount": 40,
          "percentage": null,
          "user_name": "Taylor Lee",
          "user_email": "taylor@example.com"
        }
      ]
    }
  ]
}
```

### GET /expenses/{expenseId}
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": {
    "id": 101,
    "group_id": 7,
    "paid_by": 42,
    "amount": 120,
    "description": "Dinner",
    "split_type": "equal",
    "created_at": "2025-12-24T12:00:00.000Z",
    "updated_at": "2025-12-24T12:00:00.000Z",
    "paid_by_name": "Alexandra Doe",
    "paid_by_email": "alex@example.com",
    "splits": [
      {
        "id": 300,
        "user_id": 42,
        "amount": 40,
        "percentage": null,
        "user_name": "Alexandra Doe",
        "user_email": "alex@example.com"
      },
      {
        "id": 301,
        "user_id": 55,
        "amount": 40,
        "percentage": null,
        "user_name": "Sam Smith",
        "user_email": "sam@example.com"
      },
      {
        "id": 302,
        "user_id": 60,
        "amount": 40,
        "percentage": null,
        "user_name": "Taylor Lee",
        "user_email": "taylor@example.com"
      }
    ]
  }
}
```

### DELETE /expenses/{expenseId}
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": {
    "success": true,
    "message": "Expense deleted successfully"
  }
}
```

---
## Balances
### GET /balances/me
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": [
    {
      "group_id": 7,
      "user_id": 55,
      "owes_to_user_id": 42,
      "amount": 40,
      "group_name": "Trip to NYC",
      "owes_to_name": "Alexandra Doe",
      "owes_to_email": "alex@example.com"
    }
  ]
}
```

### GET /groups/{groupId}/balances
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": [
    {
      "user_id": 55,
      "owes_to_user_id": 42,
      "amount": 40,
      "debtor_name": "Sam Smith",
      "debtor_email": "sam@example.com",
      "creditor_name": "Alexandra Doe",
      "creditor_email": "alex@example.com"
    },
    {
      "user_id": 60,
      "owes_to_user_id": 42,
      "amount": 40,
      "debtor_name": "Taylor Lee",
      "debtor_email": "taylor@example.com",
      "creditor_name": "Alexandra Doe",
      "creditor_email": "alex@example.com"
    }
  ]
}
```

---
## Settlements
### POST /settlements
**Headers**: `Authorization: Bearer <token>`
**Body**
```json
{
  "groupId": 7,
  "paidTo": 42,
  "amount": 20.00,
  "description": "Settling half of dinner"
}
```
**201 Response**
```json
{
  "success": true,
  "message": "Settlement created successfully",
  "data": {
    "id": 12,
    "group_id": 7,
    "paid_by": 55,
    "paid_to": 42,
    "amount": 20,
    "description": "Settling half of dinner",
    "created_at": "2025-12-24T12:30:00.000Z",
    "paid_by_name": "Sam Smith",
    "paid_by_email": "sam@example.com",
    "paid_to_name": "Alexandra Doe",
    "paid_to_email": "alex@example.com",
    "group_name": "Trip to NYC"
  }
}
```

### GET /settlements/history
**Headers**: `Authorization: Bearer <token>`
**Query (optional)**: `groupId=7`
**200 Response**
```json
{
  "success": true,
  "data": [
    {
      "id": 12,
      "group_id": 7,
      "paid_by": 55,
      "paid_to": 42,
      "amount": 20,
      "description": "Settling half of dinner",
      "created_at": "2025-12-24T12:30:00.000Z",
      "paid_by_name": "Sam Smith",
      "paid_by_email": "sam@example.com",
      "paid_to_name": "Alexandra Doe",
      "paid_to_email": "alex@example.com",
      "group_name": "Trip to NYC"
    }
  ]
}
```

---
## Ledger
### GET /ledger/me
**Headers**: `Authorization: Bearer <token>`
**Query (optional)**: `groupId=7`
**200 Response**
```json
{
  "success": true,
  "data": [
    {
      "id": 900,
      "group_id": 7,
      "transaction_type": "expense",
      "transaction_id": 101,
      "user_id": 55,
      "amount": 40,
      "balance_before": 0,
      "balance_after": 40,
      "description": "Expense split: 40",
      "metadata": null,
      "created_at": "2025-12-24T12:00:00.000Z",
      "group_name": "Trip to NYC",
      "user_name": "Sam Smith"
    },
    {
      "id": 901,
      "group_id": 7,
      "transaction_type": "settlement",
      "transaction_id": 12,
      "user_id": 55,
      "amount": -20,
      "balance_before": 40,
      "balance_after": 20,
      "description": "Settlement: paid 20 to user 42",
      "metadata": { "paidTo": 42 },
      "created_at": "2025-12-24T12:30:00.000Z",
      "group_name": "Trip to NYC",
      "user_name": "Sam Smith"
    }
  ]
}
```

### GET /ledger/group/{groupId}
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": [
    {
      "id": 900,
      "group_id": 7,
      "transaction_type": "expense",
      "transaction_id": 101,
      "user_id": 55,
      "amount": 40,
      "balance_before": 0,
      "balance_after": 40,
      "description": "Expense split: 40",
      "metadata": null,
      "created_at": "2025-12-24T12:00:00.000Z",
      "group_name": "Trip to NYC",
      "user_name": "Sam Smith",
      "user_email": "sam@example.com"
    }
  ]
}
```

---
## Analytics
### GET /analytics/me
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": {
    "expenses": {
      "total_paid": 120,
      "expense_count": 1,
      "total_owed": 80,
      "expense_owed_count": 1
    },
    "settlements": {
      "total_settled": 20,
      "settlement_count": 1,
      "total_received": 0,
      "received_count": 0
    },
    "balance": {
      "total_owed": 20,
      "total_to_receive": 0,
      "net_balance": -20
    },
    "groups": {
      "group_count": 1
    }
  }
}
```

### GET /analytics/group/{groupId}
**Headers**: `Authorization: Bearer <token>`
**200 Response**
```json
{
  "success": true,
  "data": {
    "expenses": {
      "total_expenses": 120,
      "expense_count": 1
    },
    "settlements": {
      "total_settled": 20,
      "settlement_count": 1
    },
    "members": {
      "member_count": 3
    },
    "balances": {
      "total_outstanding": 60
    },
    "top_spenders": [
      {
        "user_id": 42,
        "name": "Alexandra Doe",
        "email": "alex@example.com",
        "total_spent": 120,
        "expense_count": 1
      }
    ]
  }
}
```

### GET /analytics/monthly
**Headers**: `Authorization: Bearer <token>`
**Query (optional)**: `year=2025&month=12`
**200 Response**
```json
{
  "success": true,
  "data": {
    "month": 12,
    "year": 2025,
    "expenses": {
      "total_paid": 120,
      "expense_count": 1,
      "total_owed": 80,
      "expense_owed_count": 1
    },
    "settlements": {
      "total_settled": 20,
      "total_received": 0,
      "settlement_count": 1
    }
  }
}
```
