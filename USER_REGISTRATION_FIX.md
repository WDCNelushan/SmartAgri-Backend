# User Registration Fix - Testing Guide

## Problem Fixed
**Error**: `TypeError: Cannot destructure property 'email' of 'req.body' as it is undefined`

**Root Cause**: The user registration route was missing the multer middleware to handle multipart form data (file uploads).

## Changes Made

### 1. Updated `routes/userRouter.js`
- Added missing `upload` middleware import
- Added `userImageUpload` configuration for handling multiple file types
- Applied multer middleware to both registration and profile update routes

### 2. Updated `controllers/userController.js`
- Added safety check for undefined `req.body`
- Improved error handling

## How to Test the Fix

### Method 1: Using Postman

1. **Create a new POST request to**: `http://localhost:5000/api/users/`

2. **Set request type to**: `form-data` (not JSON)

3. **Add the following fields**:
   ```
   Key: email          | Value: test@example.com
   Key: name           | Value: John Doe
   Key: nic            | Value: 123456789V
   Key: phone          | Value: 0771234567
   Key: address        | Value: Test Address
   Key: district       | Value: Colombo
   Key: password       | Value: testpassword123
   Key: role           | Value: farmer
   ```

4. **Optional: Add image files**:
   ```
   Key: profilePicture | Type: File | Select an image file
   Key: farmPictures   | Type: File | Select farm images (for farmers)
   ```

5. **Send the request** - should now work without the destructuring error

### Method 2: Using cURL

```bash
curl -X POST http://localhost:5000/api/users/ \
  -F "email=test@example.com" \
  -F "name=John Doe" \
  -F "nic=123456789V" \
  -F "phone=0771234567" \
  -F "address=Test Address" \
  -F "district=Colombo" \
  -F "password=testpassword123" \
  -F "role=farmer"
```

### Method 3: Using HTML Form (for frontend testing)

```html
<form action="http://localhost:5000/api/users/" method="POST" enctype="multipart/form-data">
  <input type="email" name="email" value="test@example.com" required>
  <input type="text" name="name" value="John Doe" required>
  <input type="text" name="nic" value="123456789V" required>
  <input type="tel" name="phone" value="0771234567" required>
  <input type="text" name="address" value="Test Address" required>
  <select name="district" required>
    <option value="Colombo">Colombo</option>
    <!-- other districts... -->
  </select>
  <input type="password" name="password" value="testpassword123" required>
  <select name="role" required>
    <option value="farmer">Farmer</option>
    <option value="buyer">Buyer</option>
    <option value="driver">Driver</option>
  </select>
  <input type="file" name="profilePicture" accept="image/*">
  <input type="file" name="farmPictures" accept="image/*" multiple>
  <button type="submit">Register</button>
</form>
```

## Expected Responses

### Success Response
```json
{
  "success": true,
  "message": "User created successfully",
  "user": {
    "_id": "...",
    "email": "test@example.com",
    "name": "John Doe",
    "role": "farmer"
  }
}
```

### Validation Error Response
```json
{
  "success": false,
  "message": "All common fields are required"
}
```

### New Safety Check Response (if req.body is still undefined)
```json
{
  "success": false,
  "message": "Request body is missing. Please ensure you're sending form data properly."
}
```

## Additional Notes

- **Content-Type**: When sending multipart form data, don't manually set `Content-Type: application/json`
- **File Limits**: Max 5MB per image file, max 10 files per field
- **Supported Roles**: farmer, buyer, driver
- **Required Fields**: email, name, nic, phone, address, district, password, role

## Troubleshooting

If you still get errors:

1. **Check server logs** for more detailed error messages
2. **Verify multer installation**: `npm list multer`
3. **Ensure proper form encoding**: Use `multipart/form-data` not `application/json`
4. **Check file sizes**: Ensure images are under 5MB each

The fix should resolve the original destructuring error and properly handle file uploads in user registration.