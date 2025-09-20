import { BlobServiceClient } from "@azure/storage-blob";
import { v1 as uuidv1 } from "uuid";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

class AzureUserBlobService {
  constructor() {
    this.connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    this.containerName = "user"; // Dedicated container for User-related files
    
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
      console.log(`Container '${this.containerName}' ensured to exist`);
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
      
      return {
        fileName: fileName,
        url: blockBlobClient.url,
        uploadResponse
      };
    } catch (error) {
      console.error("Error uploading file to Azure User container:", error.message);
      throw new Error(`Azure User upload failed: ${error.message}`);
    }
  }

  async uploadMultipleFiles(files, folderPath = "") {
    try {
      const uploadPromises = files.map(file => this.uploadFile(file, folderPath));
      return await Promise.all(uploadPromises);
    } catch (error) {
      console.error("Error uploading multiple files to User container:", error.message);
      throw error;
    }
  }

  async downloadFile(fileName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(fileName);
      const downloadResponse = await blockBlobClient.download();
      return downloadResponse;
    } catch (error) {
      console.error("Error downloading file from Azure User container:", error.message);
      throw new Error(`Azure User download failed: ${error.message}`);
    }
  }

  async deleteFile(fileName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(fileName);
      await blockBlobClient.delete();
      return { success: true, message: "File deleted successfully from User container" };
    } catch (error) {
      console.error("Error deleting file from Azure User container:", error.message);
      throw new Error(`Azure User delete failed: ${error.message}`);
    }
  }

  async deleteMultipleFiles(fileNames) {
    try {
      const deletePromises = fileNames.map(fileName => this.deleteFile(fileName));
      return await Promise.all(deletePromises);
    } catch (error) {
      console.error("Error deleting multiple files from User container:", error.message);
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
      console.error("Error listing files from Azure User container:", error.message);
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
      throw new Error("Invalid Azure User blob URL");
    }
  }

  // User-specific helper methods
  async uploadUserProfilePicture(file, userId) {
    return await this.uploadFile(file, `profiles/${userId}`);
  }

  async uploadShopPictures(files, userId) {
    return await this.uploadMultipleFiles(files, `shops/${userId}`);
  }

  async uploadFarmPictures(files, userId) {
    return await this.uploadMultipleFiles(files, `farms/${userId}`);
  }

  async uploadVehiclePictures(files, userId) {
    return await this.uploadMultipleFiles(files, `vehicles/${userId}`);
  }

  async uploadUserDocuments(files, userId) {
    return await this.uploadMultipleFiles(files, `documents/${userId}`);
  }

  async deleteUserFolder(userId, folderType) {
    try {
      const prefix = `${folderType}/${userId}/`;
      const files = await this.listFiles(prefix);
      const fileNames = files.map(file => file.name);
      
      if (fileNames.length > 0) {
        return await this.deleteMultipleFiles(fileNames);
      }
      
      return { success: true, message: `No files found in ${folderType} folder for user ${userId}` };
    } catch (error) {
      console.error(`Error deleting user ${folderType} folder:`, error.message);
      throw error;
    }
  }
}

// Export singleton instance
const azureUserBlobService = new AzureUserBlobService();
export default azureUserBlobService;