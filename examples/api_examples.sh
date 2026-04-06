#!/bin/bash

# Finance Dashboard API Examples
# This script contains example curl commands to test the API endpoints
# Make sure the server is running on localhost:3000 before executing

BASE_URL="http://localhost:3000/api"

echo "Finance Dashboard API Examples"
echo "=============================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Helper function to print section headers
print_section() {
    echo -e "\n${YELLOW}=== $1 ===${NC}"
}

# Helper function to make requests and show responses
make_request() {
    local method=$1
    local endpoint=$2
    local data=$3
    local headers=$4
    
    echo -e "\n${GREEN}$method $endpoint${NC}"
    if [ -n "$data" ]; then
        echo "Request body: $data"
    fi
    
    if [ -n "$headers" ]; then
        curl -X "$method" "$BASE_URL$endpoint" -H "$headers" -H "Content-Type: application/json" -d "$data" | jq '.' 2>/dev/null || curl -X "$method" "$BASE_URL$endpoint" -H "$headers" -H "Content-Type: application/json" -d "$data"
    else
        curl -X "$method" "$BASE_URL$endpoint" -H "Content-Type: application/json" -d "$data" | jq '.' 2>/dev/null || curl -X "$method" "$BASE_URL$endpoint" -H "Content-Type: application/json" -d "$data"
    fi
}

# Health check
print_section "Health Check"
curl -s "$BASE_URL/../health" | jq '.' 2>/dev/null || curl -s "$BASE_URL/../health"

# Authentication examples
print_section "Authentication"

# Register a new user
make_request "POST" "/auth/register" '{
    "username": "test_user",
    "email": "test@example.com",
    "password": "password123",
    "roleId": 2
}'

# Login user
echo -e "\n${GREEN}POST /auth/login${NC}"
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" -H "Content-Type: application/json" -d '{
    "email": "admin@finance.com",
    "password": "admin123"
}')

echo $LOGIN_RESPONSE | jq '.' 2>/dev/null || echo $LOGIN_RESPONSE

# Extract token from login response
TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
AUTH_HEADER="Authorization: Bearer $TOKEN"

echo -e "\n${YELLOW}Token extracted: ${TOKEN:0:20}...${NC}"

# Verify token
make_request "GET" "/auth/verify" "" "$AUTH_HEADER"

# User management examples
print_section "User Management"

# Get current user profile
make_request "GET" "/users/profile" "" "$AUTH_HEADER"

# Get all users (admin only)
make_request "GET" "/users" "" "$AUTH_HEADER"

# Get user roles
make_request "GET" "/users/roles" "" "$AUTH_HEADER"

# Financial records examples
print_section "Financial Records"

# Get all records
make_request "GET" "/records" "" "$AUTH_HEADER"

# Create a new record
make_request "POST" "/records" '{
    "categoryId": 1,
    "amount": 1500.00,
    "type": "income",
    "date": "2024-03-15",
    "description": "Sample income record"
}' "$AUTH_HEADER"

# Create an expense record
make_request "POST" "/records" '{
    "categoryId": 4,
    "amount": 75.50,
    "type": "expense",
    "date": "2024-03-16",
    "description": "Sample expense record"
}' "$AUTH_HEADER"

# Get records with filters
make_request "GET" "/records?type=expense&limit=5" "" "$AUTH_HEADER"

# Get categories
make_request "GET" "/records/categories" "" "$AUTH_HEADER"

# Get category statistics
make_request "GET" "/records/categories/stats" "" "$AUTH_HEADER"

# Dashboard examples
print_section "Dashboard Analytics"

# Get financial summary
make_request "GET" "/dashboard/summary" "" "$AUTH_HEADER"

# Get category totals
make_request "GET" "/dashboard/categories" "" "$AUTH_HEADER"

# Get monthly trends
make_request "GET" "/dashboard/trends?months=6" "" "$AUTH_HEADER"

# Get recent activity
make_request "GET" "/dashboard/recent?limit=5" "" "$AUTH_HEADER"

# Get complete overview
make_request "GET" "/dashboard/overview" "" "$AUTH_HEADER"

# Get detailed statistics
make_request "GET" "/dashboard/stats" "" "$AUTH_HEADER"

# Error handling examples
print_section "Error Handling Examples"

# Invalid login
make_request "POST" "/auth/login" '{
    "email": "invalid@example.com",
    "password": "wrongpassword"
}'

# Invalid record creation (missing required fields)
make_request "POST" "/records" '{
    "amount": 100.00
}' "$AUTH_HEADER"

# Unauthorized access (try to access without token)
make_request "GET" "/users/profile"

# Invalid endpoint
curl -s "$BASE_URL/nonexistent" | jq '.' 2>/dev/null || curl -s "$BASE_URL/nonexistent"

echo -e "\n${YELLOW}=== API Examples Complete ===${NC}"
echo -e "\n${GREEN}Tips:${NC}"
echo "1. Make sure the server is running: npm run dev"
echo "2. Initialize the database: npm run init-db"
echo "3. Load sample data: node examples/sample_data.js"
echo "4. Check the README.md for more detailed API documentation"
