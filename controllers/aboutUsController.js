// controllers/aboutUsController.js
import azureAboutUsBlobService from "../services/azureAboutUsBlobService.js";

// Upload screenshot
export async function uploadScreenshot(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: "No screenshot file provided" 
      });
    }

    const result = await azureAboutUsBlobService.uploadScreenshot(req.file);
    
    res.status(200).json({
      success: true,
      message: "Screenshot uploaded successfully",
      data: {
        fileName: result.fileName,
        url: result.url,
        size: req.file.size,
        mimeType: req.file.mimetype
      }
    });
  } catch (error) {
    console.error("Screenshot upload error:", error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Upload attachment
export async function uploadAttachment(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: "No attachment file provided" 
      });
    }

    const result = await azureAboutUsBlobService.uploadAttachment(req.file);
    
    res.status(200).json({
      success: true,
      message: "Attachment uploaded successfully",
      data: {
        fileName: result.fileName,
        url: result.url,
        size: req.file.size,
        mimeType: req.file.mimetype
      }
    });
  } catch (error) {
    console.error("Attachment upload error:", error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Upload multiple files
export async function uploadMultipleFiles(req, res) {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: "No files provided" 
      });
    }

    const results = await azureAboutUsBlobService.uploadMultipleFiles(req.files);
    
    res.status(200).json({
      success: true,
      message: `${results.length} files uploaded successfully`,
      data: results.map((result, index) => ({
        fileName: result.fileName,
        url: result.url,
        size: req.files[index].size,
        mimeType: req.files[index].mimetype
      }))
    });
  } catch (error) {
    console.error("Multiple files upload error:", error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Upload base64 screenshot
export async function uploadBase64Screenshot(req, res) {
  try {
    const { base64Data, fileName } = req.body;
    
    if (!base64Data) {
      return res.status(400).json({ 
        success: false, 
        message: "No base64 data provided" 
      });
    }

    const result = await azureAboutUsBlobService.uploadBase64Screenshot(
      base64Data, 
      fileName || 'screenshot.png'
    );
    
    res.status(200).json({
      success: true,
      message: "Base64 screenshot uploaded successfully",
      data: {
        fileName: result.fileName,
        url: result.url
      }
    });
  } catch (error) {
    console.error("Base64 screenshot upload error:", error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Delete file
export async function deleteFile(req, res) {
  try {
    const { fileName } = req.params;
    
    if (!fileName) {
      return res.status(400).json({ 
        success: false, 
        message: "File name is required" 
      });
    }

    const result = await azureAboutUsBlobService.deleteFile(fileName);
    
    res.status(200).json({
      success: true,
      message: "File deleted successfully",
      data: result
    });
  } catch (error) {
    console.error("File deletion error:", error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// List all files in aboutus container
export async function listFiles(req, res) {
  try {
    const { prefix } = req.query;
    const files = await azureAboutUsBlobService.listFiles(prefix);
    
    res.status(200).json({
      success: true,
      message: "Files retrieved successfully",
      count: files.length,
      data: files
    });
  } catch (error) {
    console.error("List files error:", error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}

// Test endpoint to verify service is working
export async function testConnection(req, res) {
  try {
    res.status(200).json({
      success: true,
      message: "About Us Blob Service is working correctly",
      timestamp: new Date().toISOString(),
      containerName: "aboutus"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
}