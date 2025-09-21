# Profile Picture Upload Debug Test

## Step-by-Step Debug Process

### 1. First, let's test basic user registration and login

**Register User:**
```bash
POST http://localhost:5000/api/users
Content-Type: application/json

{
  "email": "debug.test@smartagri.com",
  "name": "Debug Test User",
  "nic": "123456789V",
  "phone": "0771234567",
  "address": "Debug Address, Colombo",
  "district": "Colombo",
  "password": "DebugPassword123",
  "role": "buyer",
  "shopName": "Debug Shop"
}
```

**Expected Response:**
- Status: 201
- Should return user ID - **SAVE THIS ID**

**Login User:**
```bash
POST http://localhost:5000/api/users/login
Content-Type: application/json

{
  "email": "debug.test@smartagri.com",
  "password": "DebugPassword123"
}
```

**Expected Response:**
- Status: 200
- Should return JWT token - **SAVE THIS TOKEN**

### 2. Check user profile BEFORE upload

```bash
GET http://localhost:5000/api/users/{USER_ID}
Authorization: Bearer {JWT_TOKEN}
```

**Expected Response:**
- Status: 200
- profilePic should be the default URL: `https://uxwing.com/wp-content/themes/uxwing/download/peoples-avatars/user-profile-icon.png`

### 3. Upload profile picture with debug logging

```bash
POST http://localhost:5000/api/users/{USER_ID}/upload/profile-picture
Authorization: Bearer {JWT_TOKEN}
Content-Type: multipart/form-data

Form data:
- profilePicture: [SELECT AN IMAGE FILE]
```

**Watch the server console output for:**
```
=== PROFILE PICTURE UPLOAD DEBUG ===
User ID: [user_id]
File info: { originalname: '...', mimetype: 'image/...', size: ... }
Starting Azure upload...
Azure upload result: { fileName: '...', url: 'https://...', uploadResponse: ... }
Finding user in database...
User found, current profilePic: https://uxwing.com/...
Updating profilePic to: https://[azure-url]
User saved, new profilePic: https://[azure-url]
=== UPLOAD COMPLETE ===
```

**Expected Response:**
- Status: 200
- Should return Azure blob URL in `data.url`
- Should return the same URL in `data.userProfilePic`

### 4. Check user profile AFTER upload

```bash
GET http://localhost:5000/api/users/{USER_ID}
Authorization: Bearer {JWT_TOKEN}
```

**Watch the server console output for:**
```
=== GET USER DEBUG ===
User ID: [user_id]
User profilePic: https://[azure-url]
=== END DEBUG ===
```

**Expected Response:**
- Status: 200
- profilePic should now be the Azure blob URL, NOT the default image

---

## Debugging Checklist

If the issue persists, check these in order:

### ✅ Server Setup Issues
- [ ] Server is running on port 5000
- [ ] MongoDB is connected
- [ ] No error messages in server startup

### ✅ Authentication Issues
- [ ] JWT token is being generated correctly
- [ ] JWT token is being sent in Authorization header
- [ ] User ID is valid and exists in database

### ✅ File Upload Issues
- [ ] File is being received by server (check req.file in debug logs)
- [ ] File is valid image format (JPG, PNG, etc.)
- [ ] File size is under 5MB limit
- [ ] Multer middleware is working

### ✅ Azure Storage Issues
- [ ] Azure connection string is configured
- [ ] Azure container exists and is accessible
- [ ] Azure upload returns valid URL
- [ ] Azure blob URL is publicly accessible

### ✅ Database Issues
- [ ] User is found in database during upload
- [ ] profilePic field is being updated
- [ ] User.save() is completing successfully
- [ ] No database connection issues

### ✅ Response Issues
- [ ] Upload response includes correct Azure URL
- [ ] Get user response includes updated profilePic
- [ ] No caching issues on client side

---

## Common Issues and Solutions

### Issue 1: "No file provided" error
**Cause:** File not being sent or multer not processing it
**Solution:** 
- Check form-data format in Postman
- Ensure field name is exactly "profilePicture"
- Check multer middleware configuration

### Issue 2: Azure upload fails
**Cause:** Azure configuration issues
**Solution:**
- Verify AZURE_STORAGE_CONNECTION_STRING environment variable
- Check Azure container permissions
- Test Azure connection independently

### Issue 3: User not found during upload
**Cause:** Invalid user ID or database connection
**Solution:**
- Verify user ID is correct (from registration/login)
- Check MongoDB connection
- Verify user exists in database

### Issue 4: Database update fails
**Cause:** Schema validation or database permissions
**Solution:**
- Check user schema allows profilePic updates
- Verify database write permissions
- Check for any schema validation errors

### Issue 5: URL not persisting
**Cause:** Database save not completing or being reverted
**Solution:**
- Check for any middleware that might override the field
- Verify no other processes are updating the user
- Check database transaction handling

---

## Environment Variables Needed

Make sure these are set in your .env file:

```env
MONGO_DB_URI=mongodb://...
SECRET=your-jwt-secret
AZURE_STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=https;AccountName=...
```

---

## Test with curl (Alternative to Postman)

If you prefer command line testing:

```bash
# Register
curl -X POST http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -d '{"email":"debug.test@smartagri.com","name":"Debug User","nic":"123456789V","phone":"0771234567","address":"Debug Address","district":"Colombo","password":"DebugPassword123","role":"buyer","shopName":"Debug Shop"}'

# Login  
curl -X POST http://localhost:5000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{"email":"debug.test@smartagri.com","password":"DebugPassword123"}'

# Upload (replace USER_ID and JWT_TOKEN)
curl -X POST http://localhost:5000/api/users/USER_ID/upload/profile-picture \
  -H "Authorization: Bearer JWT_TOKEN" \
  -F "profilePicture=@/path/to/your/image.jpg"

# Get user
curl -X GET http://localhost:5000/api/users/USER_ID \
  -H "Authorization: Bearer JWT_TOKEN"
```