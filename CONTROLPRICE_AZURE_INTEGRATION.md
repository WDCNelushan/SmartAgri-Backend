# ControlPrice Azure Integration Guide

## Overview
The ControlPrice functionality has been enhanced to support image uploads using a dedicated Azure Blob Storage container called "controlcrops". This integration allows agricultural officers to upload crop images when managing control prices.

## New Features

### 1. Image Upload Support
- **Container**: `controlcrops` (dedicated Azure container)
- **File Types**: Images only (jpg, png, gif, etc.)
- **Max Size**: 5MB per image
- **Organization**: Files are organized by year/month folders

### 2. Updated API Endpoints

#### POST /api/controlprices
Create a new control price entry with optional image upload.

**Request Type**: `multipart/form-data`

**Fields**:
- `ControlPriceCropName` (required): Name of the crop
- `ControlPrice` (required): Price value
- `ControlPriceCropImage` (optional): Image file upload

**Example using Postman**:
1. Set method to POST
2. Set URL to: `http://localhost:8080/api/controlprices`
3. Add Authorization header with Bearer token
4. In Body tab, select "form-data"
5. Add text fields: `ControlPriceCropName`, `ControlPrice`
6. Add file field: `ControlPriceCropImage` and select image file

#### PUT /api/controlprices/:ControlPriceID
Update an existing control price entry with optional image replacement.

**Request Type**: `multipart/form-data`

**Fields**:
- Any field from the model can be updated
- `ControlPriceCropImage` (optional): New image file (replaces existing)

### 3. Image Management
- **Upload**: Images are automatically uploaded to Azure when creating/updating
- **Delete**: Images are automatically deleted from Azure when control price is deleted
- **Replace**: Old images are automatically deleted when new ones are uploaded during updates

### 4. File Organization
Images are stored in Azure with the following structure:
```
controlcrops/
├── controlprices/
│   ├── 2025/
│   │   ├── 1/  (January)
│   │   ├── 2/  (February)
│   │   └── ...
│   └── 2026/
│       └── ...
```

## Authentication & Authorization
- **Create/Update/Delete**: Requires Agricultural Officer role
- **Read operations**: Available to all authenticated users

## Error Handling
- If image upload fails, the operation continues but returns an error message
- If image deletion fails during updates/deletes, a warning is logged but the operation continues
- File type validation ensures only images are uploaded
- File size validation prevents uploads larger than 5MB

## Migration Notes
- Existing control price entries will continue to work
- Old image URLs (if any) will be preserved
- New uploads will use the dedicated `controlcrops` container

## Testing
Use the provided Postman collection to test the new functionality. Make sure to:
1. Test creation with and without images
2. Test updates with and without image replacement
3. Test deletion to ensure images are cleaned up
4. Verify proper error handling for invalid file types/sizes

## Environment Setup
Ensure the following environment variable is set:
```
AZURE_STORAGE_CONNECTION_STRING=your_azure_connection_string
```

The `controlcrops` container will be automatically created if it doesn't exist.