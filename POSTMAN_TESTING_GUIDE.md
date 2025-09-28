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

---

# Officer Image Upload Testing Guide

## Overview
This guide explains how to test the officer image upload functionality using Azure Blob Storage with Postman.

## Files Created
1. `postman-collection-officer-image-upload.json` - Complete testing collection for officer image uploads
2. `postman-environment.json` - Environment variables (already exists)

## Azure Setup Prerequisites

### 1. Environment Variables
Ensure these environment variables are set in your `.env` file:
```env
AZURE_STORAGE_CONNECTION_STRING=your_azure_storage_connection_string
AZURE_OFFICER_CONTAINER_NAME=officers
```

### 2. Azure Storage Account
- Create an Azure Storage Account
- Get the connection string from Azure Portal
- The container "officers" will be created automatically

## Setup Instructions

### 1. Import Officer Testing Collection
1. Open Postman
2. Click **Import** button
3. Import `postman-collection-officer-image-upload.json`
4. Select "SmartAgri Development Environment" in the environment dropdown

### 2. Prepare Test Images
Prepare test images for upload:
- **Valid images**: JPEG, PNG, GIF, WebP, BMP files
- **Size limit**: 5MB for profile pictures
- **Invalid files**: Text files, PDFs (for error testing)

### 3. Start Your Server
```bash
npm start
```
Server should be running on `http://localhost:5000`

## Testing Workflow

### Step 1: Authentication
1. **Login Admin** - Required to create new officers
   - Update credentials in the request body
   - Token will be stored as `admin_jwt_token`

2. **Login Officer** - Required to test profile updates
   - Update credentials for an existing officer
   - Token will be stored as `officer_jwt_token`

### Step 2: Officer Creation with Images
Test creating officers with different scenarios:

1. **Create Agri Officer with Profile Picture**
   - Upload an image file in the `profilePicture` field
   - Verify Azure blob URL in response
   - Officer should have `role: "agriOfficer"` and `district` field

2. **Create Admin Officer with Profile Picture**
   - Same as above but `role: "admin"`
   - Should NOT have `district` field

3. **Create Officer without Image**
   - Test fallback to default profile picture
   - Should get default URL: `user-profile-icon.png`

### Step 3: Profile Updates
1. **Update Profile with New Image**
   - Upload new profile picture
   - Old image should be deleted from Azure (check Azure portal)
   - New image URL should be returned

2. **Update Profile (Text Only)**
   - Update name, phone without image
   - Profile picture should remain unchanged

### Step 4: Dedicated Profile Picture Upload
1. **Upload Profile Picture Only**
   - Use the dedicated endpoint: `POST /api/officers/profile-picture`
   - Should replace existing profile picture

2. **Error Testing**
   - Try uploading without file (should get 400 error)
   - Try uploading invalid file type (should get validation error)
   - Try without authentication (should get 401 error)

## API Endpoints Tested

### Officer Creation
- `POST /api/officers` - Create new officer with optional profile picture

### Profile Management
- `PATCH /api/officers/profile` - Update officer profile with optional image
- `POST /api/officers/profile-picture` - Dedicated profile picture upload

### Authentication (Shared with Users)
- `POST /api/users/login` - Officer/Admin login (same endpoint as users)

## Expected Responses

### Successful Officer Creation
```json
{
    "success": true,
    "message": "Officer created successfully",
    "officer": {
        "id": "64a5b2c3d4e5f6789a0b1c2d",
        "name": "Test Officer",
        "email": "test@smartagri.com",
        "role": "agriOfficer",
        "district": "Colombo",
        "profilePic": "https://yourstorageaccount.blob.core.windows.net/officers/profile-pictures/64a5b2c3d4e5f6789a0b1c2d/uuid.jpg"
    }
}
```

### Successful Profile Picture Upload
```json
{
    "success": true,
    "message": "Profile picture uploaded successfully",
    "profilePicUrl": "https://yourstorageaccount.blob.core.windows.net/officers/profile-pictures/64a5b2c3d4e5f6789a0b1c2d/uuid.jpg",
    "officer": {
        // officer details with updated profilePic
    }
}
```

## Verification Steps

### 1. Azure Portal Check
- Go to Azure Storage Account → Containers → officers
- Verify images are uploaded to correct folder structure:
  ```
  officers/
  └── profile-pictures/
      └── {officer_id}/
          └── {uuid}.{extension}
  ```

### 2. Database Check
- Verify officer records have correct `profilePic` URLs
- Check that old URLs are replaced when updating

### 3. File Cleanup
- When updating profile pictures, old files should be deleted
- Default profile pictures should not be deleted

## Troubleshooting

### Common Issues
1. **Azure Connection Failed**: Check `AZURE_STORAGE_CONNECTION_STRING`
2. **Container Access Denied**: Verify Azure storage permissions
3. **File Too Large**: Check 5MB limit for profile pictures
4. **Invalid File Type**: Only image files are allowed

### Debug Tips
- Check server console for detailed error messages
- Use Azure Storage Explorer to verify blob operations
- Monitor network requests in Postman console

## Role Support
The system supports both officer roles:
- **agriOfficer**: Agricultural officers (require district)
- **admin**: System administrators (no district required)

Both roles can upload and update profile pictures with the same functionality.