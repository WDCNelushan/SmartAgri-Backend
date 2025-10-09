# SmartAgri Update Farmer & Officer Details - Postman Collection Guide

## Overview
This Postman collection provides comprehensive testing for updating farmer and agricultural officer profiles in the SmartAgri Backend API. It includes authentication, profile updates with both JSON and form-data (file uploads), and validation testing.

## Collection Features

### 🔐 Authentication
- **Login User (Farmer)** - Authenticates a farmer user and stores the auth token
- **Login Officer (AgriOfficer)** - Authenticates an agricultural officer and stores the auth token

### 👨‍🌾 Update Farmer Details
- **Update Farmer Profile (JSON Only)** - Updates farmer basic information and farm pictures URLs
- **Update Farmer Profile with Images** - Updates farmer profile including file uploads for profile and farm pictures
- **Update Buyer Profile (Shop Details)** - Updates buyer-specific information including shop name and pictures
- **Update Driver Profile (Vehicle Details)** - Updates driver-specific information including license and vehicle details

### 👨‍💼 Update Officer Details
- **Update Officer Profile (JSON Only)** - Updates officer basic information (name, phone, district)
- **Update Officer Profile with Image** - Updates officer profile including profile picture upload
- **Upload Officer Profile Picture Only** - Dedicated endpoint for uploading only the profile picture

### ✅ Validation Tests
- **Invalid Email Format** - Tests email validation
- **Invalid Name Format** - Tests name validation (only letters and spaces allowed)
- **Invalid District** - Tests district enum validation
- **Missing Authorization** - Tests authentication requirement

## Setup Instructions

### 1. Import Collection and Environment
1. Import `postman-collection-update-farmer-officer.json` into Postman
2. Import `postman-environment.json` for environment variables
3. Set the `base_url` environment variable to your server URL (default: `http://localhost:5000`)

### 2. Environment Variables
The collection uses these environment variables:
- `base_url` - Your API base URL
- `auth_token` - User authentication token (auto-set after login)
- `officer_auth_token` - Officer authentication token (auto-set after officer login)

### 3. Required Test Data

#### For User Login (Farmer):
```json
{
    "email": "farmer@example.com",
    "password": "password123"
}
```

#### For Officer Login:
```json
{
    "email": "officer@example.com", 
    "password": "password123"
}
```

**Note**: Update these credentials to match existing users in your database.

## API Endpoints Tested

### User Profile Updates
- `PATCH /api/users/profile` - Update user profile (farmers, buyers, drivers)

### Officer Profile Updates  
- `PUT /api/officers/profile` - Update officer profile
- `POST /api/officers/profile-picture` - Upload officer profile picture

## Request Examples

### Farmer Profile Update (JSON)
```json
{
    "name": "Updated Farmer Name",
    "phone": "+94771234567",
    "address": "123 Updated Farm Road, Colombo",
    "district": "Colombo",
    "farmPictures": [
        "https://example.com/farm1.jpg",
        "https://example.com/farm2.jpg"
    ]
}
```

### Buyer Profile Update (JSON)
```json
{
    "name": "Updated Buyer Name",
    "phone": "+94771234569", 
    "address": "789 Market Street, Kandy",
    "district": "Kandy",
    "shopName": "Updated Fresh Mart",
    "shopPictures": [
        "https://example.com/shop1.jpg",
        "https://example.com/shop2.jpg"
    ]
}
```

### Driver Profile Update (JSON)
```json
{
    "name": "Updated Driver Name",
    "phone": "+94771234570",
    "address": "321 Transport Lane, Galle", 
    "district": "Galle",
    "licenseNumber": "D1234567890",
    "vehicles": [
        {
            "vehicleType": "Small Truck",
            "numberPlate": "WP CAB-1234",
            "vehiclePictures": [
                "https://example.com/truck1.jpg",
                "https://example.com/truck2.jpg"
            ]
        }
    ]
}
```

### Officer Profile Update (JSON)
```json
{
    "name": "Updated Agricultural Officer",
    "phone": "+94711234567",
    "nic": "123456789V",
    "district": "Colombo"
}
```

## File Upload Testing

### For requests with file uploads:
1. Enable the file upload fields in the form-data section
2. Select actual image files for testing
3. Supported file types: JPG, PNG, GIF
4. Maximum file sizes and limits are defined in the backend

### Form-Data Fields for User Profile Updates:
- `profilePicture` - Single profile picture file
- `farmPictures` - Multiple farm picture files (farmers only)
- `shopPictures` - Multiple shop picture files (buyers only)  
- `vehiclePictures` - Multiple vehicle picture files (drivers only)

### Form-Data Fields for Officer Profile Updates:
- `profilePicture` - Single profile picture file

## Validation Rules

### Common Field Validations:
- **Email**: Must be valid email format
- **Name**: Only letters and spaces allowed
- **Phone**: Must be valid phone number format
- **NIC**: Must match Sri Lankan NIC format (9 digits + V or 12 digits)
- **District**: Must be one of the predefined Sri Lankan districts

### Role-Specific Validations:
- **Farmer**: Farm pictures are optional
- **Buyer**: Shop name is required
- **Driver**: License number and vehicle details are required
- **Officer**: District is required for agriOfficer role

## Expected Response Structure

### Successful Update Response:
```json
{
    "success": true,
    "message": "Profile updated successfully",
    "user": {
        "id": "user_id",
        "name": "Updated Name",
        "email": "user@example.com", 
        "role": "farmer",
        "nic": "123456789V",
        "phone": "+94771234567",
        "address": "Updated Address",
        "district": "Colombo",
        "profilePic": "https://azure.blob.url/profile.jpg",
        "farmerDetails": {
            "farmPictures": ["https://azure.blob.url/farm1.jpg"],
            "status": "approved"
        }
    }
}
```

### Error Response:
```json
{
    "success": false,
    "message": "Validation error message"
}
```

## Running the Tests

### Sequential Testing:
1. **Authentication**: Run login requests first to set auth tokens
2. **Profile Updates**: Test profile updates with valid data
3. **File Uploads**: Test file upload functionality
4. **Validation**: Test error scenarios and validation

### Collection Runner:
- Use Postman's Collection Runner for automated testing
- Set appropriate delays between requests if needed
- Monitor test results and response times

## Security Notes

### Authentication:
- All profile update endpoints require valid JWT tokens
- Tokens are automatically set by login requests
- Users can only update their own profiles

### File Upload Security:
- Files are uploaded to Azure Blob Storage
- File type and size restrictions are enforced
- Old files are automatically deleted when updated

### Data Privacy:
- Password fields are never returned in responses
- Sensitive data is properly validated and sanitized

## Troubleshooting

### Common Issues:

1. **401 Unauthorized**: 
   - Ensure you've run the login request first
   - Check that auth_token is set in environment

2. **400 Bad Request**:
   - Verify request data format
   - Check field validations (email format, district enum, etc.)

3. **404 Not Found**:
   - Verify the user/officer exists in database
   - Check the endpoint URLs

4. **File Upload Issues**:
   - Ensure files are properly selected in form-data
   - Check file size and type restrictions
   - Verify multipart/form-data content type

### Debug Tips:
- Check Postman console for detailed error logs
- Verify environment variables are set correctly
- Use the test scripts to validate responses
- Monitor server logs for backend errors

## Contributing

When adding new tests:
1. Follow the existing naming convention
2. Add appropriate test scripts for validation
3. Include both success and error scenarios
4. Update this documentation accordingly

## Version History

- **v1.0.0** - Initial collection with comprehensive farmer and officer profile update testing