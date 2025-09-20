# Crop Image Upload with Azure Blob Storage

This implementation allows you to upload crop images to Microsoft Azure Blob Storage.

## Setup Instructions

### 1. Azure Storage Account Configuration

1. Go to your Azure Portal
2. Navigate to your Storage Account
3. Go to "Access keys" section
4. Copy the complete connection string (it should look like this):
   ```
   DefaultEndpointsProtocol=https;AccountName=youraccount;AccountKey=yourkey==;EndpointSuffix=core.windows.net
   ```

### 2. Update Environment Variables

Update your `.env` file with the correct Azure connection string:

```env
AZURE_STORAGE_CONNECTION_STRING="DefaultEndpointsProtocol=https;AccountName=yourstorageaccount;AccountKey=youraccountkey==;EndpointSuffix=core.windows.net"
AZURE_CONTAINER_NAME="crops"
```

### 3. Test Azure Connection

Run the test script to verify your Azure configuration:

```bash
node test-azure.js
```

## API Endpoints

### Create Crop with Images

**POST** `/api/crops/with-images`

**Headers:**
- `Authorization: Bearer <your-jwt-token>`
- `Content-Type: multipart/form-data`

**Form Data:**
- `name`: Crop name (required)
- `quantity`: Crop quantity (required)
- `harvestDate`: Harvest date (required)
- `price`: Price (required)
- `ControlPrice`: Control price (required)
- `description`: Description (required)
- `expectedPeriod`: Expected period (optional, default: 7)
- `isTransportProvided`: Transport provided (optional, default: false)
- `main_image`: Main image file (optional, single file)
- `additional_images`: Additional images (optional, multiple files, max 5)

**Example using cURL:**
```bash
curl -X POST "http://localhost:3000/api/crops/with-images" \
  -H "Authorization: Bearer your-jwt-token" \
  -F "name=Tomatoes" \
  -F "quantity=100" \
  -F "harvestDate=2024-12-31" \
  -F "price=500" \
  -F "ControlPrice=450" \
  -F "description=Fresh organic tomatoes" \
  -F "main_image=@path/to/main-image.jpg" \
  -F "additional_images=@path/to/image1.jpg" \
  -F "additional_images=@path/to/image2.jpg"
```

### Update Crop with Images

**PUT** `/api/crops/:cropId/with-images`

Same parameters as create, but updates existing crop.

### Regular CRUD Operations (without images)

All existing endpoints still work:
- **POST** `/api/crops` - Create crop without images
- **GET** `/api/crops` - Get all crops
- **GET** `/api/crops/:cropId` - Get crop by ID
- **PUT** `/api/crops/:cropId` - Update crop without images
- **DELETE** `/api/crops/:cropId` - Delete crop (includes image cleanup)
- **GET** `/api/crops/own` - Get own crops
- **GET** `/api/crops/search/:query` - Search crops

## Image Storage Structure

Images are stored in Azure Blob Storage with the following structure:
```
crops/
  2024/
    1/     (January)
      uuid1.jpg
      uuid2.png
    2/     (February)
      uuid3.jpg
```

## Error Handling

The system handles various error scenarios:
- Invalid file types (only images allowed)
- File size limits (5MB per file)
- Azure connection issues
- Authentication errors
- Ownership verification

## Features

- ✅ Secure image upload to Azure Blob Storage
- ✅ Automatic image cleanup on crop deletion
- ✅ Support for main image and multiple additional images
- ✅ File type validation (images only)
- ✅ File size limits (5MB per file)
- ✅ Organized folder structure by date
- ✅ Unique filename generation using UUID
- ✅ User authentication and ownership verification
- ✅ Backward compatibility with existing non-image endpoints

## Testing

1. First test Azure connection: `node test-azure.js`
2. Use Postman or similar tool to test the endpoints
3. Verify images are uploaded to your Azure Storage container
4. Check that image URLs are properly stored in MongoDB

## Troubleshooting

### Connection Issues
- Verify your Azure connection string is correct
- Check that your storage account exists and is accessible
- Ensure the container name matches your configuration

### Upload Issues
- Check file size (max 5MB per file)
- Verify file type (images only)
- Ensure you're authenticated and have farmer role
- Check network connectivity to Azure

### Permission Issues
- Verify JWT token is valid
- Ensure user has farmer role
- Check crop ownership for update/delete operations