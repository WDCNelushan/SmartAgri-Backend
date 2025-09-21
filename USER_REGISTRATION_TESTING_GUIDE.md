# SmartAgri User Registration & Profile Picture Upload Testing Guide

## Overview
This guide provides step-by-step instructions for testing buyer user registration and profile picture upload functionality using Postman.

## Prerequisites
1. **Server Running**: Ensure your SmartAgri backend server is running on `http://localhost:5000`
2. **Database Connected**: Make sure MongoDB connection is established
3. **Azure Storage**: Ensure Azure Blob Storage is properly configured for file uploads
4. **Postman**: Have Postman installed and ready to use

## Import the Collection

1. Open Postman
2. Click "Import" button
3. Select the file: `SmartAgri_User_Registration_Testing.json`
4. The collection will be imported with all necessary tests

## Collection Variables

The collection uses these variables that are automatically managed:
- `base_url`: Server URL (default: http://localhost:5000)
- `jwt_token`: Authentication token (automatically set after login)
- `user_id`: User ID (automatically set after registration)

## Test Scenarios

### 1. Register Buyer User
**Endpoint**: `POST /api/users`

**Purpose**: Create a new buyer user account

**Test Data**:
```json
{
  "email": "buyer.test@smartagri.com",
  "name": "John Buyer",
  "nic": "123456789V",
  "phone": "0771234567",
  "address": "123 Main Street, Colombo",
  "district": "Colombo",
  "password": "SecurePassword123",
  "role": "buyer",
  "shopName": "Fresh Mart Shop"
}
```

**Expected Result**: 
- Status Code: 201
- User created successfully
- Returns user details with buyer role

### 2. Login Buyer User
**Endpoint**: `POST /api/users/login`

**Purpose**: Authenticate the newly created user and get JWT token

**Test Data**:
```json
{
  "email": "buyer.test@smartagri.com",
  "password": "SecurePassword123"
}
```

**Expected Result**:
- Status Code: 200
- JWT token received
- Token automatically stored for subsequent requests

### 3. Upload Profile Picture
**Endpoint**: `POST /api/users/{userId}/upload/profile-picture`

**Purpose**: Upload a profile picture to Azure Blob Storage

**Requirements**:
- Must be authenticated (uses JWT token from step 2)
- File must be an image (JPG, PNG, etc.)
- Maximum file size: 5MB

**Steps**:
1. In Postman, go to the "Upload Profile Picture" request
2. In the Body tab, select "form-data"
3. For the "profilePicture" key, change type to "File"
4. Click "Select Files" and choose an image file from your computer
5. Send the request

**Expected Result**:
- Status Code: 200
- Returns Azure blob URL
- File uploaded to Azure Storage

### 4. Verify Profile Picture Upload
**Endpoint**: `GET /api/users/{userId}`

**Purpose**: Confirm the profile picture URL was saved to the user profile

**Expected Result**:
- Status Code: 200
- User profile contains `profilePic` field
- URL points to Azure blob storage

### 5. Upload Shop Pictures (Optional)
**Endpoint**: `POST /api/users/{userId}/upload/shop-pictures`

**Purpose**: Test additional file upload functionality for shop pictures

## Validation Tests

The collection includes tests for validation scenarios:

### 6. Invalid Registration Data
Tests validation with:
- Invalid email format
- Invalid NIC format
- Invalid phone number
- Invalid district
- Weak password

### 7. Duplicate Registration
Tests duplicate detection with:
- Same email address
- Should return 400 error

## Running the Tests

### Option 1: Run Individual Tests
1. Execute requests one by one in order
2. Check the response for each request
3. Verify the "Test Results" tab shows all tests passing

### Option 2: Run Collection
1. Click on the collection name
2. Click "Run collection"
3. Select all requests
4. Click "Run SmartAgri User Registration & Profile Upload Testing"
5. Review the test results

## Expected Test Results

All tests should pass with the following results:
- ✅ Status codes match expected values
- ✅ Response structures are correct
- ✅ Authentication tokens are properly handled
- ✅ File uploads return valid Azure URLs
- ✅ Validation errors are properly caught
- ✅ User data is correctly stored and retrieved

## Troubleshooting

### Common Issues

1. **Server Not Running**
   - Error: Connection refused
   - Solution: Ensure server is running on port 5000

2. **Database Connection Issues**
   - Error: MongoDB connection errors
   - Solution: Check MongoDB connection string and service

3. **Azure Storage Issues**
   - Error: File upload fails
   - Solution: Verify Azure credentials and container configuration

4. **Authentication Errors**
   - Error: 401 Unauthorized
   - Solution: Ensure JWT token is properly set (run login first)

5. **File Upload Issues**
   - Error: No file provided
   - Solution: Make sure to select an actual file in form-data

### Validation Errors

The API includes comprehensive validation:
- **Email**: Must be valid format
- **NIC**: Must be 9 digits + V or 12 digits
- **Phone**: Must be Sri Lankan format (07XXXXXXXX)
- **District**: Must be valid Sri Lankan district
- **Role**: Must be "farmer", "buyer", or "driver"
- **Shop Name**: Required for buyers, letters and spaces only

## File Upload Specifications

- **Accepted Formats**: JPG, JPEG, PNG, GIF
- **Maximum Size**: 5MB per file
- **Storage**: Azure Blob Storage
- **Authentication**: Required (JWT token)

## Sample Response Examples

### Successful Registration
```json
{
  "success": true,
  "message": "User created successfully",
  "user": {
    "id": "65f8a9b123c456789def0123",
    "email": "buyer.test@smartagri.com",
    "name": "John Buyer",
    "role": "buyer",
    "district": "Colombo"
  }
}
```

### Successful File Upload
```json
{
  "success": true,
  "message": "Profile picture uploaded successfully",
  "data": {
    "url": "https://smartagristorage.blob.core.windows.net/user-profile-pictures/65f8a9b123c456789def0123_profile_1234567890.jpg",
    "fileName": "65f8a9b123c456789def0123_profile_1234567890.jpg"
  }
}
```

## Additional Notes

1. **Test Data**: Feel free to modify the test data in the collection
2. **Clean Up**: After testing, you may want to delete test users from the database
3. **Environment**: You can create different environments for development/staging/production
4. **File Cleanup**: Test files uploaded to Azure may need manual cleanup

## Next Steps

After successful testing:
1. Test other user roles (farmer, driver)
2. Test additional file upload endpoints
3. Integrate with frontend application
4. Set up automated testing pipeline