# Postman Testing Guide for Farmers & Drivers Endpoints

## Overview
This guide explains how to test the following SmartAgri API endpoints using Postman:
- `GET /api/users/farmers` - Get all farmers
- `GET /api/users/drivers` - Get all drivers

## Files Created
1. `postman-collection-farmers-drivers.json` - Postman collection with API tests
2. `postman-environment.json` - Environment variables for local development

## Setup Instructions

### 1. Import Collection and Environment
1. Open Postman
2. Click **Import** button
3. Import `postman-collection-farmers-drivers.json`
4. Import `postman-environment.json`
5. Select "SmartAgri Development Environment" in the environment dropdown

### 2. Start Your Server
Ensure your SmartAgri backend server is running:
```bash
npm start
# or
node index.js
```
Server should be running on `http://localhost:5000`

### 3. Get Authentication Token
Before testing the farmers and drivers endpoints, you need to authenticate:

1. **Use the "Login User" request**:
   - Update the request body with valid credentials:
   ```json
   {
       "email": "your_valid_email@example.com",
       "password": "your_password"
   }
   ```
   - Send the request
   - The response will automatically set the `auth_token` environment variable

## API Endpoints Details

### 1. GET /api/users/farmers
**Purpose**: Retrieve all users with role "farmer"

**Authentication**: Required (JWT token)

**Headers**:
```
Authorization: Bearer {{auth_token}}
Content-Type: application/json
```

**Expected Response**:
```json
{
    "success": true,
    "count": 2,
    "farmers": [
        {
            "_id": "...",
            "email": "farmer@example.com",
            "name": "John Farmer",
            "nic": "123456789V",
            "phone": "+94771234567",
            "address": "Farm Address",
            "district": "Colombo",
            "role": "farmer",
            "farmerDetails": {
                "status": "approved",
                "farmPictures": ["url1", "url2"]
            },
            "createdAt": "2023-09-18T10:30:00.000Z",
            "updatedAt": "2023-09-18T10:30:00.000Z"
        }
    ]
}
```

**Notes**:
- Password field is excluded from response
- Returns all farmers regardless of status
- Currently commented permission checks (admin/buyer/agriOfficer roles)

### 2. GET /api/users/drivers
**Purpose**: Retrieve all users with role "driver"

**Authentication**: Required (JWT token)

**Headers**:
```
Authorization: Bearer {{auth_token}}
Content-Type: application/json
```

**Expected Response**:
```json
{
    "success": true,
    "count": 1,
    "drivers": [
        {
            "_id": "...",
            "email": "driver@example.com",
            "name": "Mike Driver",
            "nic": "456789123V",
            "phone": "+94772345678",
            "address": "Driver Address",
            "district": "Gampaha",
            "role": "driver",
            "driverDetails": {
                "licenseNumber": "DL123456",
                "vehicleType": "Truck",
                "numberPlate": "ABC-1234",
                "isAvailable": true,
                "vehiclePictures": ["url1", "url2"]
            },
            "createdAt": "2023-09-18T12:00:00.000Z",
            "updatedAt": "2023-09-18T12:00:00.000Z"
        }
    ]
}
```

**Notes**:
- Password field is excluded from response
- Returns all drivers regardless of availability status
- Currently commented permission checks (admin/buyer roles)

## Error Responses

### 1. No Authentication Token
**Status**: 401 Unauthorized
```json
{
    "success": false,
    "message": "Not authorized, no token"
}
```

### 2. Invalid Token
**Status**: 401 Unauthorized
```json
{
    "success": false,
    "message": "Not authorized, token failed"
}
```

### 3. User Not Found
**Status**: 401 Unauthorized
```json
{
    "success": false,
    "message": "Not authorized, user not found"
}
```

### 4. Server Error
**Status**: 500 Internal Server Error
```json
{
    "success": false,
    "message": "Failed to get farmers/drivers",
    "error": "Error details..."
}
```

## Automated Tests Included

The collection includes automated tests that check:

### For Both Endpoints:
- ✅ Status code is 200
- ✅ Response has success = true
- ✅ Response contains data array (farmers/drivers)
- ✅ Response has count property
- ✅ Data items have correct role ('farmer'/'driver')
- ✅ Password field is not included in response

## Testing Workflow

1. **First**: Run "Login User" to get authentication token
2. **Then**: Run "Get All Farmers" to test farmers endpoint
3. **Finally**: Run "Get All Drivers" to test drivers endpoint

## Troubleshooting

### Common Issues:
1. **401 Unauthorized**: Check if auth token is valid and not expired
2. **Server not responding**: Ensure backend server is running on port 5000
3. **Empty arrays**: Check if database has users with farmer/driver roles
4. **CORS errors**: Ensure CORS is properly configured in the backend

### Database Requirements:
- MongoDB connection should be established
- Users collection should exist
- Test users with roles 'farmer' and 'driver' should be present

## Security Notes

⚠️ **Important**: The current implementation has role-based permission checks commented out. In production, these should be enabled to restrict access:

```javascript
// Commented code in getFarmers() and getDrivers():
// if (requestUser.role !== "admin" && requestUser.role !== "buyer" && requestUser.role !== "agriOfficer") {
//     return res.status(403).json({
//         success: false,
//         message: "You do not have permission to view farmers"
//     });
// }
```

When these are enabled, only users with appropriate roles can access these endpoints.