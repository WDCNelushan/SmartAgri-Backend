import { BlobServiceClient } from "@azure/storage-blob";
import { v1 as uuidv1 } from "uuid";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

class AzureAboutUsBlobService {
  constructor() {
    this.connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
    this.containerName = "aboutus"; // Container for about us screenshots and attachments
    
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
      console.error("Error creating aboutus container:", error.message);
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
      
      console.log(`File uploaded successfully to aboutus container: ${fileName}`);
      
      return {
        fileName: fileName,
        url: blockBlobClient.url,
        uploadResponse
      };
    } catch (error) {
      console.error("Error uploading file to Azure aboutus container:", error.message);
      throw new Error(`Azure aboutus upload failed: ${error.message}`);
    }
  }

  async uploadMultipleFiles(files, folderPath = "") {
    try {
      const uploadPromises = files.map(file => this.uploadFile(file, folderPath));
      return await Promise.all(uploadPromises);
    } catch (error) {
      console.error("Error uploading multiple files to aboutus:", error.message);
      throw error;
    }
  }

  async downloadFile(fileName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(fileName);
      const downloadResponse = await blockBlobClient.download();
      return downloadResponse;
    } catch (error) {
      console.error("Error downloading file from aboutus container:", error.message);
      throw new Error(`Azure aboutus download failed: ${error.message}`);
    }
  }

  async deleteFile(fileName) {
    try {
      const blockBlobClient = this.containerClient.getBlockBlobClient(fileName);
      await blockBlobClient.delete();
      console.log(`File deleted successfully from aboutus: ${fileName}`);
      return { success: true, message: "File deleted successfully" };
    } catch (error) {
      console.error("Error deleting file from aboutus container:", error.message);
      throw new Error(`Azure aboutus delete failed: ${error.message}`);
    }
  }

  async deleteMultipleFiles(fileNames) {
    try {
      const deletePromises = fileNames.map(fileName => this.deleteFile(fileName));
      return await Promise.all(deletePromises);
    } catch (error) {
      console.error("Error deleting multiple files from aboutus:", error.message);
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
      console.error("Error listing files from aboutus container:", error.message);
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
      throw new Error("Invalid Azure blob URL for aboutus");
    }
  }

  // Helper methods for specific about us content types
  async uploadScreenshot(file) {
    // Validate image file types for screenshots
    const allowedImageTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/gif',
      'image/webp',
      'image/bmp'
    ];

    if (!allowedImageTypes.includes(file.mimetype)) {
      throw new Error('Invalid screenshot file type. Allowed types: JPEG, JPG, PNG, GIF, WebP, BMP');
    }

    // Check file size (limit to 10MB for screenshots)
    const maxSize = 10 * 1024 * 1024; // 10MB in bytes
    if (file.buffer.length > maxSize) {
      throw new Error('Screenshot file size exceeds 10MB limit');
    }

    return await this.uploadFile(file, "screenshots");
  }

  async uploadAttachment(file) {
    // Validate attachment file types
    const allowedAttachmentTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/bmp',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'text/plain',
      'text/csv'
    ];

    if (!allowedAttachmentTypes.includes(file.mimetype)) {
      throw new Error('Invalid attachment file type. Allowed types: Images, PDF, DOC, DOCX, XLS, XLSX, TXT, CSV');
    }

    // Check file size (limit to 25MB for attachments)
    const maxSize = 25 * 1024 * 1024; // 25MB in bytes
    if (file.buffer.length > maxSize) {
      throw new Error('Attachment file size exceeds 25MB limit');
    }

    return await this.uploadFile(file, "attachments");
  }

  async uploadTicketAttachment(file) {
    // Special method for ticket attachments with validation
    return await this.uploadAttachment(file);
  }

  async deleteScreenshot(fileName) {
    return await this.deleteFile(fileName);
  }

  async deleteAttachment(fileName) {
    return await this.deleteFile(fileName);
  }

  async deleteTicketAttachment(fileName) {
    return await this.deleteFile(fileName);
  }

  // Utility method to process base64 data URLs (commonly used for screenshots)
  async uploadBase64Screenshot(base64Data, originalName = 'screenshot.png') {
    try {
      // Extract base64 data and mime type
      const matches = base64Data.match(/^data:(.+);base64,(.+)$/);
      if (!matches) {
        throw new Error('Invalid base64 data URL format');
      }

      const mimeType = matches[1];
      const base64Content = matches[2];
      const buffer = Buffer.from(base64Content, 'base64');

      // Create a file-like object
      const file = {
        originalname: originalName,
        mimetype: mimeType,
        buffer: buffer
      };

      return await this.uploadScreenshot(file);
    } catch (error) {
      console.error("Error uploading base64 screenshot:", error.message);
      throw new Error(`Base64 screenshot upload failed: ${error.message}`);
    }
  }
}

// Export singleton instance
const azureAboutUsBlobService = new AzureAboutUsBlobService();
export default azureAboutUsBlobService;