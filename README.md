# 💸 Expense Sharing System – Backend

A comprehensive **Splitwise-class** expense sharing backend system built with Node.js, Express, and MySQL. Features ledger-grade accounting, automatic balance simplification, and comprehensive analytics.

## 🎯 Features

- **Group Expense Sharing** - Create groups and share expenses
- **Smart Split Handling** - Equal, Exact, and Percentage splits
- **Auto Balance Simplification** - Automatically reduces debt chains (A owes B, B owes C → A owes C)
- **Clean Settlements** - Track and record payments
- **Ledger-Grade Accounting** - Immutable audit trail for all transactions
- **Analytics** - Comprehensive reports and statistics
- **RESTful API** - Well-documented with Swagger/OpenAPI
- **Docker Support** - All dependencies containerized

## 🏗️ Architecture

```
API Gateway (Express)
├── Auth Service
├── Group Service
├── Expense Service
├── Balance Engine
├── Ledger Service
├── Settlement Service
└── Analytics Service
```

## 📋 Prerequisites

- Docker and Docker Compose
- Node.js 18+ (if running without Docker)
- MySQL 8.0+ (if running without Docker)
- Redis (if running without Docker)

## 🚀 Quick Start

### Using Docker (Recommended)

1. **Clone and navigate to the project:**
   ```bash
   cd divide
   ```

2. **Create environment file:**
   ```bash
   cp .env.example .env
   ```

3. **Start all services:**
   ```bash
   docker-compose up -d
   ```

   This will start:
   - MySQL database (port 3306)
   - Redis cache (port 6379)
   - Node.js application (port 3000)

4. **View logs:**
   ```bash
   docker-compose logs -f app
   ```

5. **Access the API:**
   - API: http://localhost:3000
   - Swagger Documentation: http://localhost:3000/api-docs
   - Health Check: http://localhost:3000/health

### Manual Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials
   ```

3. **Start MySQL and Redis:**
   - Ensure MySQL is running and create the database
   - Ensure Redis is running

4. **Initialize database:**
   ```bash
   # The schema will be auto-created if using Docker
   # For manual setup, run the SQL in src/database/init.sql
   ```

5. **Start the server:**
   ```bash
   npm start
   # or for development
   npm run dev
   ```

## 📚 API Documentation

Once the server is running, visit **http://localhost:3000/api-docs** for interactive Swagger documentation.

### Key Endpoints

#### 🔐 Authentication
- `POST /auth/signup` - Register a new user
- `POST /auth/login` - Login user
- `GET /auth/profile` - Get user profile
- `PATCH /auth/profile` - Update user profile

#### 👥 Groups
- `POST /groups` - Create a group
- `GET /groups` - Get user's groups
- `GET /groups/{groupId}` - Get group details
- `POST /groups/{groupId}/members` - Add member
- `DELETE /groups/{groupId}/members/{userId}` - Remove member
- `POST /groups/{groupId}/leave` - Leave group

#### 💰 Expenses
- `POST /groups/{groupId}/expenses` - Create expense
- `GET /groups/{groupId}/expenses` - Get group expenses
- `GET /expenses/{expenseId}` - Get expense details
- `DELETE /expenses/{expenseId}` - Delete expense

#### 📊 Balances
- `GET /balances/me` - Get user balances
- `GET /groups/{groupId}/balances` - Get group balances

#### 💳 Settlements
- `POST /settlements` - Create settlement
- `GET /settlements/history` - Get settlement history

#### 📒 Ledger
- `GET /ledger/me` - Get user ledger
- `GET /ledger/group/{groupId}` - Get group ledger

#### 📈 Analytics
- `GET /analytics/me` - Get user analytics
- `GET /analytics/group/{groupId}` - Get group analytics
- `GET /analytics/monthly` - Get monthly analytics

## 🗄️ Database Schema

### Core Tables

- **users** - User accounts
- **groups** - Expense groups
- **group_members** - Group membership and roles
- **expenses** - Expense records
- **expense_splits** - How expenses are split
- **balance_sheet** - Net balances between users
- **settlements** - Payment records
- **ledger** - Immutable transaction audit trail

## 🔧 Configuration

Edit `.env` file to configure:

```env
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=expense_user
DB_PASSWORD=expense_password
DB_NAME=expense_sharing

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d
```

## 🧪 Testing

### Using Swagger UI

1. Start the server
2. Visit http://localhost:3000/api-docs
3. Click "Authorize" and enter a JWT token
4. Test endpoints directly from the UI

### Example API Calls

**1. Signup:**
```bash
curl -X POST http://localhost:3000/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "name": "John Doe"
  }'
```

**2. Login:**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

**3. Create Group (with token):**
```bash
curl -X POST http://localhost:3000/groups \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Trip to Paris",
    "description": "Summer vacation expenses"
  }'
```

## 🔐 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Input validation with Joi
- SQL injection protection (parameterized queries)
- CORS enabled
- Error handling middleware

## 🎨 Business Logic

### Expense Split Types

1. **Equal** - Split equally among all members
2. **Exact** - Specify exact amounts for each member
3. **Percentage** - Split based on percentages

### Balance Simplification

The system automatically simplifies debt chains:
- A owes B $100
- B owes C $100
- **Simplified to:** A owes C $100

This happens automatically after every expense or settlement.

## 📦 Project Structure

```
divide/
├── src/
│   ├── config/          # Configuration files
│   ├── database/        # Database schema and connection
│   ├── middleware/      # Express middleware
│   ├── routes/          # API routes
│   ├── services/        # Business logic services
│   ├── utils/           # Utility functions
│   └── server.js        # Main server file
├── docker-compose.yml   # Docker Compose configuration
├── Dockerfile           # Docker image definition
├── package.json         # Dependencies
└── README.md           # This file
```

## 🐳 Docker Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f

# Rebuild and restart
docker-compose up -d --build

# Access MySQL
docker exec -it expense-mysql mysql -u expense_user -p expense_sharing

# Access Redis
docker exec -it expense-redis redis-cli
```

## 🚧 Development

```bash
# Install dependencies
npm install

# Run in development mode (with nodemon)
npm run dev

# Run migrations
npm run migrate
```

## 📝 Notes

- All transactions are atomic (ACID compliant)
- Ledger entries are immutable
- Balance simplification runs automatically
- Settlements are idempotent
- All endpoints require authentication except signup/login

## 🤝 Contributing

This is a production-ready backend system designed for interview demonstrations. It showcases:
- Microservice architecture patterns
- Database design and optimization
- RESTful API design
- Security best practices
- Comprehensive documentation

## 📄 License

ISC

---

**Built with ❤️ for expense sharing**

