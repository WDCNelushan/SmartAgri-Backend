import { BlobServiceClient } from "@azure/storage-blob";
import { v1 as uuidv1 } from "uuid";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

class AzureUserBlobService {
  constructor() {
    this.connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    this.containerName = process.env.AZURE_USER_CONTAINER_NAME || "users";
    
    if (!this.connectionString) {
      throw new Error("Azure Storage connection string is not configured");
    }
    
    this.blobServiceClient = BlobServiceClient.fromConnectionString(this.connectionString);
    this.containerClient = this.blobServiceClient.getContainerClient(this.containerName);
  }

  async ensureContainerExists() {
    try {
      await this.containerClient.createIfNotExists({
        access: "blob" // Public read access for blobs
      });
      console.log(`User container '${this.containerName}' ensured to exist`);
    } catch (error) {
      console.error("Error creating user container:", error.message);
      throw error;
    }
  }

  async uploadFile(file, folderPath = "") {
    try {
      await this.ensureContainerExists();
      
      // Generate unique filename
      const fileExtension = file.originalname.split('.').pop();
      const fileName = folderPath 
        ? `${folderPath}/${uuidv1()}.${fileExtension}`
        : `${uuidv1()}.${fileExtension}`;
      
      const blockBlobClient = this.containerClient.getBlockBlobClient(fileName);
      
      // Upload file buffer
      const uploadResponse = await blockBlobClient.upload(
        file.buffer, 
        file.buffer.length,
        {
          blobHTTPHeaders: {
            blobContentType: file.mimetype
          }
        }
      );
      
      console.log(`User file uploaded successfully: ${fileName}`);
      
      return {
        fileName: fileName,
        url: blockBlobClient.url,
        uploadResponse
      };
    } catch (error) {
      console.error("Error uploading file to Azure users container:", error.message);
      throw new Error(`Azure users upload failed: ${error.message}`);
    }
  }

  async uploadMultipleFiles(files, folderPath = "") {
    try {
      const uploadPromises = files.map(file => this.uploadFile(file, folderPath));
      return await Promise.all(uploadPromises);
    } catch (error) {
      console.error("Error uploading multiple files to users:", error.message);
      throw error;
    }
  }

  async downloadFile(fileName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(fileName);
      const downloadResponse = await blockBlobClient.download();
      return downloadResponse;
    } catch (error) {
      console.error("Error downloading file from users container:", error.message);
      throw new Error(`Azure users download failed: ${error.message}`);
    }
  }

  async deleteFile(fileName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(fileName);
      await blockBlobClient.delete();
      console.log(`User file deleted successfully: ${fileName}`);
      return { success: true, message: "File deleted successfully" };
    } catch (error) {
      console.error("Error deleting file from users container:", error.message);
      throw new Error(`Azure users delete failed: ${error.message}`);
    }
  }

  async deleteMultipleFiles(fileNames) {
    try {
      const deletePromises = fileNames.map(fileName => this.deleteFile(fileName));
      return await Promise.all(deletePromises);
    } catch (error) {
      console.error("Error deleting multiple files from users:", error.message);
      throw error;
    }
  }

  async listFiles(prefix = "") {
    try {
      const files = [];
      for await (const blob of this.containerClient.listBlobsFlat({ prefix })) {
        files.push({
          name: blob.name,
          url: `${this.containerClient.url}/${blob.name}`,
          size: blob.properties.contentLength,
          lastModified: blob.properties.lastModified,
          contentType: blob.properties.contentType
        });
      }
      return files;
    } catch (error) {
      console.error("Error listing files from users container:", error.message);
      throw error;
    }
  }

  extractBlobNameFromUrl(url) {
    try {
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split('/');
      // Remove the first empty part and container name
      return pathParts.slice(2).join('/');
    } catch (error) {
      throw new Error("Invalid Azure blob URL");
    }
  }

  // Helper methods for specific user content types
  async uploadProfilePicture(file, userId) {
    // Validate image file types for profile pictures
    const allowedImageTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp',
      'image/bmp'
    ];

    if (!allowedImageTypes.includes(file.mimetype)) {
      throw new Error('Invalid profile picture file type. Allowed types: JPEG, JPG, PNG, GIF, WebP, BMP');
    }

    // Check file size (limit to 5MB for profile pictures)
    const maxSize = 5 * 1024 * 1024; // 5MB in bytes
    if (file.buffer.length > maxSize) {
      throw new Error('Profile picture file size exceeds 5MB limit');
    }

    return await this.uploadFile(file, `profile-pictures/${userId}`);
  }

  async uploadFarmPictures(files, farmerId) {
    // Validate image file types for farm pictures
    const allowedImageTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp',
      'image/bmp'
    ];

    // Validate each file
    for (const file of files) {
      if (!allowedImageTypes.includes(file.mimetype)) {
        throw new Error('Invalid farm picture file type. Allowed types: JPEG, JPG, PNG, GIF, WebP, BMP');
      }

      // Check file size (limit to 10MB for farm pictures)
      const maxSize = 10 * 1024 * 1024; // 10MB in bytes
      if (file.buffer.length > maxSize) {
        throw new Error('Farm picture file size exceeds 10MB limit');
      }
    }

    return await this.uploadMultipleFiles(files, `farm-pictures/${farmerId}`);
  }

  async uploadShopPictures(files, buyerId) {
    // Validate image file types for shop pictures
    const allowedImageTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp',
      'image/bmp'
    ];

    // Validate each file
    for (const file of files) {
      if (!allowedImageTypes.includes(file.mimetype)) {
        throw new Error('Invalid shop picture file type. Allowed types: JPEG, JPG, PNG, GIF, WebP, BMP');
      }

      // Check file size (limit to 10MB for shop pictures)
      const maxSize = 10 * 1024 * 1024; // 10MB in bytes
      if (file.buffer.length > maxSize) {
        throw new Error('Shop picture file size exceeds 10MB limit');
      }
    }

    return await this.uploadMultipleFiles(files, `shop-pictures/${buyerId}`);
  }

  async uploadVehiclePictures(files, driverId, vehicleIndex = 0) {
    // Validate image file types for vehicle pictures
    const allowedImageTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp',
      'image/bmp'
    ];

    // Validate each file
    for (const file of files) {
      if (!allowedImageTypes.includes(file.mimetype)) {
        throw new Error('Invalid vehicle picture file type. Allowed types: JPEG, JPG, PNG, GIF, WebP, BMP');
      }

      // Check file size (limit to 10MB for vehicle pictures)
      const maxSize = 10 * 1024 * 1024; // 10MB in bytes
      if (file.buffer.length > maxSize) {
        throw new Error('Vehicle picture file size exceeds 10MB limit');
      }
    }

    return await this.uploadMultipleFiles(files, `vehicle-pictures/${driverId}/vehicle-${vehicleIndex}`);
  }

  // Helper methods to delete specific user content types
  async deleteProfilePicture(fileName) {
    return await this.deleteFile(fileName);
  }

  async deleteFarmPictures(fileNames) {
    return await this.deleteMultipleFiles(fileNames);
  }

  async deleteShopPictures(fileNames) {
    return await this.deleteMultipleFiles(fileNames);
  }

  async deleteVehiclePictures(fileNames) {
    return await this.deleteMultipleFiles(fileNames);
  }
}

// Export singleton instance
const azureUserBlobService = new AzureUserBlobService();
export default azureUserBlobService;