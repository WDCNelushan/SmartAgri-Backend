import VideoContent from '../models/videoContent.js';
import azureContentBlobService from '../services/azureContentBlobService.js';
import NotificationService from "../services/notificationService.js";

// Validation function to check for special characters
function validateTextFields(title, description, tags) {
  const errors = [];
  
  // Define allowed characters: letters, numbers, spaces, basic punctuation
  const allowedCharPattern = /^[a-zA-Z0-9\s.,!?()-]+$/;
  
  // Validate title
  if (title) {
    if (!allowedCharPattern.test(title)) {
      errors.push('Title contains special characters. Only letters, numbers, spaces, and basic punctuation (.,!?()-) are allowed.');
    }
  }
  
  // Validate description
  if (description) {
    if (!allowedCharPattern.test(description)) {
      errors.push('Description contains special characters. Only letters, numbers, spaces, and basic punctuation (.,!?()-) are allowed.');
    }
  }
  
  // Validate tags
  if (tags && Array.isArray(tags)) {
    for (let i = 0; i < tags.length; i++) {
      const tag = tags[i];
      if (typeof tag === 'string') {
        if (!allowedCharPattern.test(tag)) {
          errors.push(`Tag "${tag}" contains special characters. Only letters, numbers, spaces, and basic punctuation (.,!?()-) are allowed.`);
        }
      }
    }
  }
  
  return errors;
}

export async function createVideo(req, res){
  try {
    // Only agriofficer can create
    if (req.user.role !== 'agriOfficer') {
      res.status(403).json({
        message: 'Only Agri Officer can upload tutorial videos'
      })
      return
    }

    // Validate title, description, and tags for special characters
    const { title, description, tags } = req.body;
    const validationErrors = validateTextFields(title, description, tags);
    
    if (validationErrors.length > 0) {
      return res.status(400).json({
        message: 'Content validation failed',
        errors: validationErrors
      });
    }

    // Check if both video and thumbnail files are provided
    if (!req.files || !req.files.video || !req.files.thumbnail) {
      return res.status(400).json({
        message: 'Both video file and thumbnail image are required'
      });
    }

    const videoFile = req.files.video[0];
    const thumbnailFile = req.files.thumbnail[0];

    let videoUrl = null;
    let videoFilename = null;
    let thumbnailUrl = null;
    let thumbnailFilename = null;

    try {
      // Upload video file
      const videoUploadResult = await azureContentBlobService.uploadVideoFile(videoFile);
      videoUrl = videoUploadResult.url;
      videoFilename = videoUploadResult.fileName;

      // Upload thumbnail image
      const thumbnailUploadResult = await azureContentBlobService.uploadVideoThumbnail(thumbnailFile);
      thumbnailUrl = thumbnailUploadResult.url;
      thumbnailFilename = thumbnailUploadResult.fileName;

    } catch (uploadError) {
      // Clean up any uploaded files if one fails
      if (videoFilename) {
        try {
          await azureContentBlobService.deleteVideoFile(videoFilename);
        } catch (cleanupError) {
          console.error('Failed to cleanup uploaded video:', cleanupError);
        }
      }
      if (thumbnailFilename) {
        try {
          await azureContentBlobService.deleteVideoThumbnail(thumbnailFilename);
        } catch (cleanupError) {
          console.error('Failed to cleanup uploaded thumbnail:', cleanupError);
        }
      }

      return res.status(400).json({
        message: 'Failed to upload video or thumbnail',
        error: uploadError.message
      });
    }

    // Create video data
    const videoData = {
      ...req.body,
      video_url: videoUrl,
      video_filename: videoFilename,
      video_size: videoFile.buffer.length,
      thumbnail_image: thumbnailUrl,
      thumbnail_filename: thumbnailFilename
    };

    const video = new VideoContent(videoData);
    await video.save();

    // Send notification to all users about new video
    try {
      await NotificationService.notifyNewVideo(video, req.user);
    } catch (notificationError) {
      console.error('Error sending new video notification:', notificationError);
      // Don't fail the video creation if notification fails
    }

    res.status(201).json({
      message: 'Tutorial video created successfully',
      video,
    })

  } catch (error) {
    // Clean up uploaded files if video creation fails
    if (videoFilename) {
      try {
        await azureContentBlobService.deleteVideoFile(videoFilename);
      } catch (cleanupError) {
        console.error('Failed to cleanup uploaded video:', cleanupError);
      }
    }
    if (thumbnailFilename) {
      try {
        await azureContentBlobService.deleteVideoThumbnail(thumbnailFilename);
      } catch (cleanupError) {
        console.error('Failed to cleanup uploaded thumbnail:', cleanupError);
      }
    }

    if (error.code === 11000) {
      return res.status(400).json({ error: 'A video with this title already exists' });
    }
    res.status(500).json({ message: 'Failed to create video' });
  }
};



export async function getVideoById(req, res) {
  try {
    const video = await VideoContent.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }
    res.json(video);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}


export async function updateVideo(req, res){
  try {
    if (req.user.role !== 'agriOfficer') {
      res.status(403).json({
        message: 'Only Agri Officer can update videos'
      })
      return
    }

    // Validate title, description, and tags for special characters if they are being updated
    const { title, description, tags } = req.body;
    const validationErrors = validateTextFields(title, description, tags);
    
    if (validationErrors.length > 0) {
      return res.status(400).json({
        message: 'Content validation failed',
        errors: validationErrors
      });
    }

    const video = await VideoContent.findById(req.params.id);
    if (!video) {
      res.status(404).json({
         message: 'Video not found' 
        })
      return  
    }

    let videoUrl = video.video_url;
    let videoFilename = video.video_filename;
    let videoSize = video.video_size;
    let thumbnailUrl = video.thumbnail_image;
    let thumbnailFilename = video.thumbnail_filename;
    
    let oldVideoFilename = video.video_filename;
    let oldThumbnailFilename = video.thumbnail_filename;

    // Handle file uploads if provided
    if (req.files) {
      // Handle new video upload if provided
      if (req.files.video && req.files.video[0]) {
        try {
          const videoUploadResult = await azureContentBlobService.uploadVideoFile(req.files.video[0]);
          videoUrl = videoUploadResult.url;
          videoFilename = videoUploadResult.fileName;
          videoSize = req.files.video[0].buffer.length;
        } catch (uploadError) {
          return res.status(400).json({
            message: 'Failed to upload new video file',
            error: uploadError.message
          });
        }
      }

      // Handle new thumbnail upload if provided
      if (req.files.thumbnail && req.files.thumbnail[0]) {
        try {
          const thumbnailUploadResult = await azureContentBlobService.uploadVideoThumbnail(req.files.thumbnail[0]);
          thumbnailUrl = thumbnailUploadResult.url;
          thumbnailFilename = thumbnailUploadResult.fileName;
        } catch (uploadError) {
          return res.status(400).json({
            message: 'Failed to upload new thumbnail image',
            error: uploadError.message
          });
        }
      }
    }

    // Update video data
    const updateData = {
      ...req.body,
      video_url: videoUrl,
      video_filename: videoFilename,
      video_size: videoSize,
      thumbnail_image: thumbnailUrl,
      thumbnail_filename: thumbnailFilename
    };

    Object.assign(video, updateData);
    await video.save();

    // Delete old files if new ones were uploaded
    if (req.files && req.files.video && req.files.video[0] && oldVideoFilename) {
      try {
        await azureContentBlobService.deleteVideoFile(oldVideoFilename);
      } catch (deleteError) {
        console.error('Failed to delete old video file:', deleteError);
        // Don't fail the update if file deletion fails
      }
    }

    if (req.files && req.files.thumbnail && req.files.thumbnail[0] && oldThumbnailFilename) {
      try {
        await azureContentBlobService.deleteVideoThumbnail(oldThumbnailFilename);
      } catch (deleteError) {
        console.error('Failed to delete old thumbnail:', deleteError);
        // Don't fail the update if image deletion fails
      }
    }

    // Send notification to all users about content update
    try {
      await NotificationService.notifyContentUpdated(video, req.user, 'Video');
    } catch (notificationError) {
      console.error('Error sending content updated notification:', notificationError);
      // Don't fail the update if notification fails
    }

    res.json({
      message: 'Video updated successfully',
      video,
    })

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export async function deleteVideo(req, res){
  try {

    const video = await VideoContent.findById(req.params.id);
    if (!video) {
        res.status(404).json({ 
        message: 'Video not found' 
      })
      return 

    }

    // Send notification to all users about content removal before deleting
    try {
      await NotificationService.notifyContentRemoved(video, req.user, 'Video');
    } catch (notificationError) {
      console.error('Error sending content removed notification:', notificationError);
      // Don't fail the deletion if notification fails
    }

    // Delete associated video file if it exists
    if (video.video_filename) {
      try {
        await azureContentBlobService.deleteVideoFile(video.video_filename);
      } catch (deleteError) {
        console.error('Failed to delete video file:', deleteError);
        // Don't fail the deletion if file cleanup fails
      }
    }

    // Delete associated thumbnail if it exists
    if (video.thumbnail_filename) {
      try {
        await azureContentBlobService.deleteVideoThumbnail(video.thumbnail_filename);
      } catch (deleteError) {
        console.error('Failed to delete video thumbnail:', deleteError);
        // Don't fail the deletion if image cleanup fails
      }
    }

    await video.deleteOne();
    res.json({ 
        message: 'Video deleted successfully' 
    });
    
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export async function incrementVideoViews(req, res){
  try {
    const video = await VideoContent.findByIdAndUpdate(
      req.params.id,
      { $inc: { view_count: 1 } },
      { new: true }
    );

    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    res.json(video);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};



export async function getAllVideos(req, res){
  try {
    const videos = await VideoContent
      .find({ status: 'active' })
      .select('_id title')    // only return id and title
      .sort({ publish_date: -1 });

    res.json({ 
      list: videos 
    });

  } catch (err) {
    res.status(500).json({ 
      message: 'Error fetching videos' 
    });
  }
};


export async function getVideosByCategory(req, res){
  try {
    const { category } = req.params;          // /api/videos/category/:category

    if (!category || category.trim() === '') {
      return res.status(400).json({ message: 'Search term is required' });
    }

    const videos = await VideoContent
      .find({ 
        status: 'active', 
        category: category 
      })
      .sort({ publish_date: -1 });

    res.json({ 
      list: videos 
    });

  } catch (err) {
    res.status(500).json({ message: 'Error fetching videos by category' });
  }
};

//take categories
export async function getVideoCategories(req, res) {
  try {
    const categories = await VideoContent.distinct("category", { status: "active" });
    res.json({ list: categories });
  } catch (err) {
    res.status(500).json({ message: "Error fetching categories" });
  }
}



export async function searchVideos(req, res){
  try {
    const { name } = req.params;         // /api/videos/search/:name

      if (!name || name.trim() === '') {
      return res.status(400).json({ message: 'Search term is required' });
    }

    const searchRegex = new RegExp(name, 'i');

    const videos = await VideoContent
      .find({ 
        status: 'active',
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { tags: searchRegex} 
        ]
      })
      .sort({ publish_date: -1 });

    res.json({ list: videos });

  } catch (err) {
    console.error("Search error:", err);
    res.status(500).json({ message: 'Error searching videos' });
  }
};