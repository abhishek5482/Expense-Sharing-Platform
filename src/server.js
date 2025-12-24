const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
require('dotenv').config();

const errorHandler = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./routes/authRoutes');
const groupRoutes = require('./routes/groupRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const balanceRoutes = require('./routes/balanceRoutes');
const settlementRoutes = require('./routes/settlementRoutes');
const ledgerRoutes = require('./routes/ledgerRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Expense Sharing System API',
      version: '1.0.0',
      description: 'A comprehensive Splitwise-class expense sharing backend system with ledger-grade accounting, balance simplification, and analytics.',
      contact: {
        name: 'API Support'
      }
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter JWT token'
        }
      }
    },
    tags: [
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Groups', description: 'Group management endpoints' },
      { name: 'Expenses', description: 'Expense management endpoints' },
      { name: 'Balances', description: 'Balance tracking endpoints' },
      { name: 'Settlements', description: 'Settlement endpoints' },
      { name: 'Ledger', description: 'Ledger and audit trail endpoints' },
      { name: 'Analytics', description: 'Analytics and reporting endpoints' }
    ]
  },
  apis: ['./src/routes/*.js', './src/server.js']
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Swagger UI
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Expense Sharing API Documentation'
}));

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/auth', authRoutes);
app.use('/groups', groupRoutes);
app.use('/groups', expenseRoutes); // Expenses under groups (POST /groups/:groupId/expenses, GET /groups/:groupId/expenses)
app.use('/expenses', expenseRoutes); // Standalone expense routes (GET /expenses/:expenseId, DELETE /expenses/:expenseId)
app.use('/balances', balanceRoutes); // User balances (GET /balances/me)
app.use('/groups', balanceRoutes); // Group balances (GET /groups/:groupId/balances)
app.use('/settlements', settlementRoutes);
app.use('/ledger', ledgerRoutes);
app.use('/analytics', analyticsRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Expense Sharing System API',
    version: '1.0.0',
    documentation: '/api-docs',
    health: '/health'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Error handler (must be last)
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
  console.log(`❤️  Health Check: http://localhost:${PORT}/health`);
});

module.exports = app;

