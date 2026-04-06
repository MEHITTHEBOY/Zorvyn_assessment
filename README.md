# Finance Dashboard Backend

A comprehensive backend API for a finance dashboard system with role-based access control, financial records management, and analytics capabilities.

## Features

- **User & Role Management**: Complete user authentication and authorization system
- **Role-Based Access Control**: Three-tier permission system (Viewer, Analyst, Admin)
- **Financial Records**: CRUD operations for income/expense tracking
- **Dashboard Analytics**: Summary statistics, trends, and insights
- **Data Validation**: Comprehensive input validation and error handling
- **Security**: JWT authentication, rate limiting, and security headers

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: SQLite with proper indexing
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Security**: Helmet, CORS, Rate Limiting
- **Password Hashing**: bcryptjs

## Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd finance-dashboard-backend
```

2. Install dependencies:
```bash
npm install
```

3. Initialize the database:
```bash
npm run init-db
```

4. Start the server:
```bash
# Development mode
npm run dev

# Production mode
npm start
```

The API will be available at `http://localhost:3000`

### Environment Variables

Create a `.env` file in the root directory:

```env
PORT=3000
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=24h
NODE_ENV=development
```

## API Documentation

### Base URL
```
http://localhost:3000/api
```

### Authentication

All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### Endpoints

#### Authentication

| Method | Endpoint | Description | Public |
|--------|----------|-------------|---------|
| POST | `/auth/login` | User login | ✅ |
| POST | `/auth/register` | User registration | ✅ |
| GET | `/auth/verify` | Verify token | ❌ |

#### Users

| Method | Endpoint | Description | Permissions |
|--------|----------|-------------|-------------|
| GET | `/users/profile` | Get current user profile | Authenticated |
| GET | `/users/:id` | Get user by ID | Admin or Own |
| GET | `/users` | Get all users | Admin |
| POST | `/users` | Create user | Admin |
| PUT | `/users/:id` | Update user | Admin or Own |
| DELETE | `/users/:id` | Delete user | Admin |
| PUT | `/users/:id/password` | Update password | Own |
| GET | `/users/roles` | Get all roles | Authenticated |

#### Financial Records

| Method | Endpoint | Description | Permissions |
|--------|----------|-------------|-------------|
| GET | `/records` | Get financial records | Read:Records |
| GET | `/records/:id` | Get specific record | Read:Records |
| POST | `/records` | Create record | Write:Records |
| PUT | `/records/:id` | Update record | Write:Records |
| DELETE | `/records/:id` | Delete record | Delete:Records |
| GET | `/records/categories` | Get categories | Authenticated |
| GET | `/records/categories/stats` | Get category stats | Read:Analytics |
| POST | `/records/categories` | Create category | Write:Users |

#### Dashboard

| Method | Endpoint | Description | Permissions |
|--------|----------|-------------|-------------|
| GET | `/dashboard/summary` | Financial summary | Read:Dashboard |
| GET | `/dashboard/categories` | Category totals | Read:Dashboard |
| GET | `/dashboard/trends` | Monthly trends | Read:Dashboard |
| GET | `/dashboard/recent` | Recent activity | Read:Dashboard |
| GET | `/dashboard/overview` | Complete overview | Read:Dashboard |
| GET | `/dashboard/stats` | Detailed statistics | Read:Analytics |

### Role Permissions

#### Viewer
- `read:dashboard` - View dashboard data
- `read:records` - View financial records

#### Analyst
- `read:dashboard` - View dashboard data
- `read:records` - View financial records
- `read:analytics` - Access analytics and insights

#### Admin
- All permissions including:
- `write:records` - Create/modify records
- `write:users` - Manage users
- `delete:records` - Delete records
- `delete:users` - Delete users

## Database Schema

### Users Table
- `id` - Primary key
- `username` - Unique username
- `email` - Unique email
- `password_hash` - Bcrypt hashed password
- `role_id` - Foreign key to roles
- `status` - active/inactive
- `created_at`, `updated_at` - Timestamps

### Roles Table
- `id` - Primary key
- `name` - Role name (viewer, analyst, admin)
- `description` - Role description
- `permissions` - JSON array of permissions

### Financial Records Table
- `id` - Primary key
- `user_id` - Foreign key to users
- `category_id` - Foreign key to categories
- `amount` - Decimal amount
- `type` - income/expense
- `date` - Transaction date
- `description` - Optional description
- `created_at`, `updated_at` - Timestamps

### Categories Table
- `id` - Primary key
- `name` - Category name
- `type` - income/expense
- `description` - Category description
- `created_at` - Creation timestamp

## Example Usage

### 1. Register a new user
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "john_doe",
    "email": "john@example.com",
    "password": "password123",
    "roleId": 2
  }'
```

### 2. Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "password123"
  }'
```

### 3. Create a financial record
```bash
curl -X POST http://localhost:3000/api/records \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-token>" \
  -d '{
    "categoryId": 1,
    "amount": 1500.00,
    "type": "income",
    "date": "2024-01-15",
    "description": "Monthly salary"
  }'
```

### 4. Get dashboard summary
```bash
curl -X GET http://localhost:3000/api/dashboard/summary \
  -H "Authorization: Bearer <your-token>"
```

## Error Handling

The API uses standard HTTP status codes and returns consistent error responses:

```json
{
  "error": "Error message",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "path": "/api/records",
  "method": "POST",
  "details": [
    {
      "field": "amount",
      "message": "\"amount\" must be a positive number"
    }
  ]
}
```

### Common Status Codes

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `409` - Conflict (duplicate data)
- `429` - Too Many Requests (rate limited)
- `500` - Internal Server Error

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with salt rounds
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **Input Validation**: Comprehensive validation using Joi
- **SQL Injection Protection**: Parameterized queries
- **Security Headers**: Helmet middleware for security headers
- **CORS**: Configurable cross-origin resource sharing

## Development

### Running Tests
```bash
npm test
```

### Database Management
```bash
# Initialize database with default data
npm run init-db
```

### Project Structure
```
src/
├── app.js                 # Main application file
├── database/
│   ├── init.js           # Database initialization
│   └── connection.js     # Database connection utilities
├── models/
│   ├── User.js           # User model
│   ├── Role.js           # Role model
│   ├── FinancialRecord.js # Financial record model
│   └── Category.js       # Category model
├── routes/
│   ├── auth.js           # Authentication routes
│   ├── users.js          # User management routes
│   ├── records.js        # Financial records routes
│   └── dashboard.js      # Dashboard analytics routes
├── middleware/
│   ├── auth.js           # Authentication middleware
│   ├── validation.js     # Input validation middleware
│   └── errorHandler.js   # Error handling middleware
└── database/             # SQLite database files
```

## Production Deployment

1. Set production environment variables
2. Use a process manager like PM2
3. Configure reverse proxy (nginx/Apache)
4. Set up SSL/TLS
5. Use a production database if needed
6. Configure monitoring and logging

## License

MIT License

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## Support

For issues and questions, please open an issue on the GitHub repository.
