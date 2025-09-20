# 📮 POSTMAN TESTING GUIDE - Crop Image Upload

## 🚀 **Step-by-Step Postman Testing**

### **STEP 1: Setup Postman Collection**

1. **Open Postman**
2. **Create New Collection**:
   - Click "New" → "Collection"
   - Name it: "SmartAgri Crop Management"
   - Save it

### **STEP 2: Test Basic Server Connection**

#### Test 1: Get All Crops (No Auth Required)
1. **Create New Request**:
   - Method: `GET`
   - URL: `http://localhost:5000/api/crops`
   - Click "Send"
   - ✅ Should return list of crops (might be empty)

#### Test 2: Check Server Health
1. **Create New Request**:
   - Method: `GET` 
   - URL: `http://localhost:5000`
   - Click "Send"
   - ✅ Should return server response

### **STEP 3: Get Authentication Token**

⚠️ **IMPORTANT**: You need a valid JWT token to test image uploads!

#### Option A: If you have login endpoint
1. **Create New Request**:
   - Method: `POST`
   - URL: `http://localhost:5000/api/users/login` (or whatever your login endpoint is)
   - Body → raw → JSON:
   ```json
   {
     "email": "your-farmer-email@example.com",
     "password": "your-password"
   }
   ```
   - Click "Send"
   - ✅ Copy the token from response

#### Option B: If no login endpoint yet
- You'll need to create a farmer user first through your user registration endpoint
- Or temporarily disable authentication for testing

### **STEP 4: Test Crop Creation Without Images**

1. **Create New Request**:
   - Method: `POST`
   - URL: `http://localhost:5000/api/crops`
   - Headers:
     - Key: `Authorization`
     - Value: `Bearer YOUR_JWT_TOKEN_HERE`
     - Key: `Content-Type`
     - Value: `application/json`
   - Body → raw → JSON:
   ```json
   {
     "name": "Test Tomatoes",
     "quantity": 50,
     "harvestDate": "2024-12-31",
     "price": 300,
     "ControlPrice": 250,
     "description": "Test crop without images"
   }
   ```
   - Click "Send"
   - ✅ Should create crop successfully

### **STEP 5: Test Crop Creation WITH Images** 🎯

#### Setup the Request:
1. **Create New Request**:
   - Method: `POST`
   - URL: `http://localhost:5000/api/crops/with-images`

#### Add Authorization:
2. **Headers Tab**:
   - Key: `Authorization`
   - Value: `Bearer YOUR_JWT_TOKEN_HERE`
   - ⚠️ **DO NOT** add `Content-Type` header (Postman will auto-set for form-data)

#### Add Form Data:
3. **Body Tab** → Select `form-data`:

   **Text Fields:**
   - Key: `name` | Value: `Fresh Tomatoes with Images`
   - Key: `quantity` | Value: `100`
   - Key: `harvestDate` | Value: `2024-12-31`
   - Key: `price` | Value: `500`
   - Key: `ControlPrice` | Value: `450`
   - Key: `description` | Value: `Premium tomatoes with high-quality images`
   - Key: `expectedPeriod` | Value: `7`
   - Key: `isTransportProvided` | Value: `false`

   **File Fields:**
   - Key: `main_image` | Type: `File` | Select an image file from your computer
   - Key: `additional_images` | Type: `File` | Select another image file
   - Key: `additional_images` | Type: `File` | Select another image file (you can add up to 5)

4. **Click "Send"**

#### Expected Success Response:
```json
{
  "message": "Crop created successfully with images",
  "cropId": "CROP0001",
  "farmerId": "farmer-id-here",
  "mainImageUrl": "https://smartagri.blob.core.windows.net/crops/2024/9/uuid.jpg",
  "additionalImages": [
    "https://smartagri.blob.core.windows.net/crops/2024/9/uuid2.jpg",
    "https://smartagri.blob.core.windows.net/crops/2024/9/uuid3.jpg"
  ],
  "crop": {
    // Full crop object with image URLs
  }
}
```

### **STEP 6: Verify Images Were Uploaded**

1. **Create New Request**:
   - Method: `GET`
   - URL: `http://localhost:5000/api/crops`
   - Click "Send"
   - ✅ Look for your crop in the response
   - ✅ Check that `main_image` and `additional_images` contain Azure blob URLs
   - ✅ Copy one of the image URLs and paste in browser - should display the image!

### **STEP 7: Test Update Crop WITH Images**

1. **Create New Request**:
   - Method: `PUT`
   - URL: `http://localhost:5000/api/crops/CROP0001/with-images` (use your actual cropID)
   - Headers:
     - Key: `Authorization`
     - Value: `Bearer YOUR_JWT_TOKEN_HERE`
   - Body → form-data:
     - Key: `name` | Value: `Updated Tomatoes`
     - Key: `description` | Value: `Updated description`
     - Key: `main_image` | Type: `File` | Select a different image
   - Click "Send"
   - ✅ Should update crop and replace the main image

### **STEP 8: Test Get Own Crops**

1. **Create New Request**:
   - Method: `GET`
   - URL: `http://localhost:5000/api/crops/own`
   - Headers:
     - Key: `Authorization`
     - Value: `Bearer YOUR_JWT_TOKEN_HERE`
   - Click "Send"
   - ✅ Should return only crops created by the authenticated farmer

## 🚨 **Common Issues & Solutions**

### Issue 1: "Authorization required" 
**Solution**: Make sure you have valid JWT token in Authorization header

### Issue 2: "Only farmers can create crops"
**Solution**: Ensure your user account has "farmer" role

### Issue 3: "Only image files allowed"
**Solution**: Upload only .jpg, .png, .gif, .webp files

### Issue 4: "File too large"
**Solution**: Each image must be under 5MB

### Issue 5: Azure connection errors
**Solution**: Run `node test-azure.js` to verify Azure connection

## 📸 **Image Requirements**

- **File Types**: JPG, PNG, GIF, WEBP
- **File Size**: Max 5MB per image
- **Main Image**: 1 file maximum
- **Additional Images**: 5 files maximum
- **Total**: Up to 6 images per crop

## 🔍 **Testing Checklist**

- [ ] Server is running (`npm start`)
- [ ] Azure connection works (`node test-azure.js`)
- [ ] Have valid JWT token for farmer user
- [ ] Test images ready (under 5MB each)
- [ ] Postman collection created
- [ ] Basic GET request works
- [ ] Crop creation without images works
- [ ] Crop creation WITH images works
- [ ] Images visible in Azure storage
- [ ] Image URLs work in browser
- [ ] Update crop with images works
- [ ] Get own crops works

## 📱 **Postman Collection Export**

Save this collection in Postman and export it for your team:
1. Right-click collection → "Export"
2. Choose v2.1 format
3. Share the JSON file with your team

## 🎯 **Next Steps After Testing**

1. ✅ Integrate with your frontend application
2. ✅ Add image display in your crop listing UI
3. ✅ Implement image preview before upload
4. ✅ Add image compression for better performance
5. ✅ Consider adding image thumbnails

Your crop image upload system is ready for production use! 🌱📸