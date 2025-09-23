import { BlobServiceClient } from "@azure/storage-blob";
import { v1 as uuidv1 } from "uuid";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

class AzureContentBlobService {
  constructor() {
    this.connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    this.containerName = "awareness"; // Container for content images
    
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
      console.error("Error creating awareness container:", error.message);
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
      
      console.log(`File uploaded successfully to awareness container: ${fileName}`);
      
      return {
        fileName: fileName,
        url: blockBlobClient.url,
        uploadResponse
      };
    } catch (error) {
      console.error("Error uploading file to Azure awareness container:", error.message);
      throw new Error(`Azure awareness upload failed: ${error.message}`);
    }
  }

  async uploadMultipleFiles(files, folderPath = "") {
    try {
      const uploadPromises = files.map(file => this.uploadFile(file, folderPath));
      return await Promise.all(uploadPromises);
    } catch (error) {
      console.error("Error uploading multiple files to awareness:", error.message);
      throw error;
    }
  }

  async downloadFile(fileName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(fileName);
      const downloadResponse = await blockBlobClient.download();
      return downloadResponse;
    } catch (error) {
      console.error("Error downloading file from awareness container:", error.message);
      throw new Error(`Azure awareness download failed: ${error.message}`);
    }
  }

  async deleteFile(fileName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(fileName);
      await blockBlobClient.delete();
      console.log(`File deleted successfully from awareness: ${fileName}`);
      return { success: true, message: "File deleted successfully" };
    } catch (error) {
      console.error("Error deleting file from awareness container:", error.message);
      throw new Error(`Azure awareness delete failed: ${error.message}`);
    }
  }

  async deleteMultipleFiles(fileNames) {
    try {
      const deletePromises = fileNames.map(fileName => this.deleteFile(fileName));
      return await Promise.all(deletePromises);
    } catch (error) {
      console.error("Error deleting multiple files from awareness:", error.message);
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
      console.error("Error listing files from awareness container:", error.message);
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

  // Helper methods for specific content types
  async uploadArticleImage(file) {
    return await this.uploadFile(file, "articles");
  }

  async uploadVideoFile(file) {
    // Validate video file types
    const allowedVideoTypes = [
      'video/mp4',
      'video/quicktime', // .mov
      'video/x-msvideo', // .avi
      'video/x-matroska', // .mkv
      'video/webm',
      'video/x-flv',
      'video/x-ms-wmv'
    ];

    if (!allowedVideoTypes.includes(file.mimetype)) {
      throw new Error('Invalid video file type. Allowed types: MP4, MOV, AVI, MKV, WebM, FLV, WMV');
    }

    // Check file size (limit to 500MB for videos)
    const maxSize = 500 * 1024 * 1024; // 500MB in bytes
    if (file.buffer.length > maxSize) {
      throw new Error('Video file size exceeds 500MB limit');
    }

    return await this.uploadFile(file, "videos");
  }

  async uploadVideoThumbnail(file) {
    return await this.uploadFile(file, "videos");
  }

  async uploadTipImage(file) {
    return await this.uploadFile(file, "tips");
  }

  async deleteArticleImage(fileName) {
    return await this.deleteFile(fileName);
  }

  async deleteVideoFile(fileName) {
    return await this.deleteFile(fileName);
  }

  async deleteVideoThumbnail(fileName) {
    return await this.deleteFile(fileName);
  }

  async deleteTipImage(fileName) {
    return await this.deleteFile(fileName);
  }
}

// Export singleton instance
const azureContentBlobService = new AzureContentBlobService();
export default azureContentBlobService;