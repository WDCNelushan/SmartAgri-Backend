# Azure User Container Integration

## Overview
The SmartAgri Backend now supports a dedicated Azure Storage container named "user" for handling user-related file uploads, including profile pictures, shop images, farm images, vehicle photos, and documents.

## Environment Configuration

The user container service uses the same Azure Storage connection string as other containers. Ensure the following environment variables are set in your `.env` file:

```properties
# Azure Storage Configuration
AZURE_STORAGE_CONNECTION_STRING="DefaultEndpointsProtocol=https;AccountName=smartagri;AccountKey=zuai/MDpcbB5iZI/4uRUFpUOrtyV43PU/U3eNLRbkEAQmE4vA91tnEAL4imeimrvs5Y3u8Uq+wCT+AStD5gCGA==;EndpointSuffix=core.windows.net"
```

## Azure Container Structure

The system now uses three containers:
- `crops` - For crop-related images and files
- `controlcrops` - For control price related images
- `user` - For user-related files (NEW)

## User Container File Organization

The user container organizes files into folders based on user type and ID:

```
user/
├── profiles/{userId}/          # Profile pictures
├── shops/{userId}/            # Shop images (for buyers)
├── farms/{userId}/            # Farm images (for farmers)  
├── vehicles/{userId}/         # Vehicle images (for drivers)
└── documents/{userId}/        # User documents
```

## Service Features

The `azureUserBlobService` provides:
- Upload single files
- Upload multiple files
- Download files
- Delete files
- List files with filtering
- User-specific helper methods for different file types
- Automatic folder organization by user ID

## API Endpoints

The following REST API endpoints are available for user file uploads:

### Upload Profile Picture
- **POST** `/api/users/:userId/upload/profile-picture`
- **Authentication:** Required
- **Content-Type:** multipart/form-data
- **Body:** `profilePicture` (single file)

### Upload Shop Pictures (Buyers)
- **POST** `/api/users/:userId/upload/shop-pictures`
- **Authentication:** Required
- **Content-Type:** multipart/form-data
- **Body:** `shopPictures` (multiple files, max 10)

### Upload Farm Pictures (Farmers)
- **POST** `/api/users/:userId/upload/farm-pictures`
- **Authentication:** Required
- **Content-Type:** multipart/form-data
- **Body:** `farmPictures` (multiple files, max 10)

### Upload Vehicle Pictures (Drivers)
- **POST** `/api/users/:userId/upload/vehicle-pictures`
- **Authentication:** Required
- **Content-Type:** multipart/form-data
- **Body:** `vehiclePictures` (multiple files, max 10)

### Upload Documents
- **POST** `/api/users/:userId/upload/documents`
- **Authentication:** Required
- **Content-Type:** multipart/form-data
- **Body:** `documents` (multiple files, max 10)

### Delete User Files
- **DELETE** `/api/users/:userId/files`
- **Authentication:** Required
- **Content-Type:** application/json
- **Body:** 
```json
{
  "fileUrls": ["url1", "url2"],
  "folderType": "profile|shop|farm|vehicle|documents"
}
```

## Usage Examples

### Frontend JavaScript (using Fetch API)

```javascript
// Upload profile picture
const uploadProfilePicture = async (userId, file) => {
  const formData = new FormData();
  formData.append('profilePicture', file);
  
  const response = await fetch(`/api/users/${userId}/upload/profile-picture`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  });
  
  return await response.json();
};

// Upload shop pictures
const uploadShopPictures = async (userId, files) => {
  const formData = new FormData();
  files.forEach(file => {
    formData.append('shopPictures', file);
  });
  
  const response = await fetch(`/api/users/${userId}/upload/shop-pictures`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    },
    body: formData
  });
  
  return await response.json();
};

// Delete user files
const deleteUserFiles = async (userId, fileUrls, folderType) => {
  const response = await fetch(`/api/users/${userId}/files`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      fileUrls,
      folderType
    })
  });
  
  return await response.json();
};
```

### Backend Service Usage

```javascript
import azureUserBlobService from '../services/azureUserBlobService.js';

// Upload profile picture
const profileResult = await azureUserBlobService.uploadUserProfilePicture(file, userId);

// Upload shop pictures
const shopResults = await azureUserBlobService.uploadShopPictures(files, userId);

// Upload farm pictures
const farmResults = await azureUserBlobService.uploadFarmPictures(files, userId);

// List user files
const userFiles = await azureUserBlobService.listFiles(`profiles/${userId}/`);

// Delete user folder
await azureUserBlobService.deleteUserFolder(userId, 'profiles');
```

## Response Format

### Successful Upload Response
```json
{
  "success": true,
  "message": "Files uploaded successfully",
  "data": {
    "urls": ["https://smartagri.blob.core.windows.net/user/profiles/userId/file1.jpg"],
    "totalImages": 5
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message",
  "error": "Detailed error information"
}
```

## File Constraints

- **File Size:** Maximum 5MB per file
- **File Types:** Images only (image/*)
- **Multiple Files:** Maximum 10 files per request
- **Authentication:** All endpoints require valid JWT token

## Container Access

The container is configured with public blob access, meaning uploaded files will be publicly accessible via their URLs for use in the frontend application.

## Testing with Postman

1. Set up authentication token in headers
2. Use multipart/form-data for file uploads
3. Include user ID in URL path
4. Test each endpoint with appropriate file types and sizes