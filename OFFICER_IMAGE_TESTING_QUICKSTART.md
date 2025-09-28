# Officer Image Upload Testing - Quick Start Guide

## 🚀 Quick Setup

### 1. Environment Setup
Make sure your `.env` file contains:
```env
AZURE_STORAGE_CONNECTION_STRING=your_connection_string_here
AZURE_OFFICER_CONTAINER_NAME=officers
```

### 2. Validate Setup
Run the validation script:
```bash
node validate-officer-image-azure.js
```

### 3. Start Server
```bash
npm start
```

## 📋 Postman Testing Steps

### Import Collections
1. Import `postman-collection-officer-image-upload.json`
2. Select "SmartAgri Development Environment"

### Testing Workflow

#### Step 1: Authentication
1. **Login Admin** - Use existing admin credentials
2. **Login Officer** - Use existing officer credentials (or create one first)

#### Step 2: Test Officer Creation
1. **Create Agri Officer with Profile Picture**
   - Upload a JPEG/PNG image file
   - Verify Azure blob URL in response
   
2. **Create Admin Officer**
   - Test admin role creation
   - No district required
   
3. **Create Officer without Image**
   - Should fallback to default image

#### Step 3: Test Profile Updates
1. **Update Profile with New Image**
   - Upload new profile picture
   - Old image should be deleted automatically
   
2. **Dedicated Profile Picture Upload**
   - Use `POST /api/officers/profile-picture`
   - Test with and without files

#### Step 4: Error Testing
1. Upload invalid file types (PDF, TXT)
2. Try without authentication
3. Try with file too large (>5MB)

## 📊 Expected Results

### Successful Creation Response
```json
{
    "success": true,
    "message": "Officer created successfully",
    "officer": {
        "id": "...",
        "name": "Test Officer",
        "role": "agriOfficer",
        "profilePic": "https://...blob.core.windows.net/officers/profile-pictures/.../uuid.jpg"
    }
}
```

### Azure Storage Structure
```
officers/
└── profile-pictures/
    └── {officer_id}/
        └── {uuid}.{extension}
```

## ✅ Verification Checklist

- [ ] Azure container "officers" created
- [ ] Officer creation with image works
- [ ] Profile picture URLs are valid Azure blob URLs
- [ ] Profile updates replace old images
- [ ] File validation works (type, size)
- [ ] Authentication required for all endpoints
- [ ] Both agriOfficer and admin roles supported

## 🔧 Troubleshooting

### Common Issues
1. **Azure Connection Failed**: Check connection string
2. **File Upload Failed**: Verify file type and size
3. **Authentication Failed**: Ensure valid JWT token
4. **Container Access Denied**: Check Azure permissions

### Debug Commands
```bash
# Check Azure connection
node validate-officer-image-azure.js

# Check server logs
npm start

# Monitor Azure Storage (use Azure Storage Explorer)
```

## 🎯 Key Testing Points

1. **Role Support**: Both agriOfficer and admin work
2. **District Validation**: agriOfficer requires district, admin doesn't
3. **File Management**: Old images deleted when updating
4. **Error Handling**: Proper validation and error messages
5. **Authentication**: All endpoints require valid JWT
6. **Azure Integration**: Files properly stored and accessible

## 📞 Quick Support

If you encounter issues:
1. Check the validation script output
2. Verify environment variables
3. Check server console for detailed errors
4. Use Azure Storage Explorer to verify uploads
5. Check Postman console for request/response details