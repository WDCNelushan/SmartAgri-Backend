import { BlobServiceClient } from "@azure/storage-blob";
import { v1 as uuidv1 } from "uuid";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

class AzureBlobService {
  constructor() {
    this.connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    this.containerName = process.env.AZURE_CONTAINER_NAME || "crops";
    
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
    } catch (error) {
      console.error("Error creating container:", error.message);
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
      console.error("Error uploading file to Azure:", error.message);
      throw new Error(`Azure upload failed: ${error.message}`);
    }
  }

  async uploadMultipleFiles(files, folderPath = "") {
    try {
      const uploadPromises = files.map(file => this.uploadFile(file, folderPath));
      return await Promise.all(uploadPromises);
    } catch (error) {
      console.error("Error uploading multiple files:", error.message);
      throw error;
    }
  }

  async downloadFile(fileName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(fileName);
      const downloadResponse = await blockBlobClient.download();
      return downloadResponse;
    } catch (error) {
      console.error("Error downloading file from Azure:", error.message);
      throw new Error(`Azure download failed: ${error.message}`);
    }
  }

  async deleteFile(fileName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(fileName);
      await blockBlobClient.delete();
      return { success: true, message: "File deleted successfully" };
    } catch (error) {
      console.error("Error deleting file from Azure:", error.message);
      throw new Error(`Azure delete failed: ${error.message}`);
    }
  }

  async deleteMultipleFiles(fileNames) {
    try {
      const deletePromises = fileNames.map(fileName => this.deleteFile(fileName));
      return await Promise.all(deletePromises);
    } catch (error) {
      console.error("Error deleting multiple files:", error.message);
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
      console.error("Error listing files from Azure:", error.message);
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
}

// Export singleton instance
const azureBlobService = new AzureBlobService();
export default azureBlobService;