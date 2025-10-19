import ArticleContent from '../models/articleContent.js';
import azureContentBlobService from '../services/azureContentBlobService.js';

// Validation function to check for length and special characters
function validateArticleTextFields(title, description, body, tags) {
  const errors = [];
  
  // Define forbidden special characters (blocking harmful ones)
  const forbiddenSpecialChars = /[!@#$%^&*+=<>{}[\]\\|`~]/;
  
  // Validate title
  if (title) {
    if (title.length > 5000) {
      errors.push('Title is too long. Maximum 5000 characters allowed.');
    }
    if (forbiddenSpecialChars.test(title)) {
      errors.push('Title contains forbidden special characters (!@#$%^&*+=<>{}[\\]|`~). Only letters, numbers, spaces, and basic punctuation (.,?()-:;\'"/) are allowed.');
    }
  }
  
  // Validate description
  if (description) {
    if (description.length > 5000) {
      errors.push('Description is too long. Maximum 5000 characters allowed.');
    }
    if (forbiddenSpecialChars.test(description)) {
      errors.push('Description contains forbidden special characters (!@#$%^&*+=<>{}[\\]|`~). Only letters, numbers, spaces, and basic punctuation (.,?()-:;\'"/) are allowed.');
    }
  }
  
  // Validate body
  if (body) {
    if (body.length > 10000) {
      errors.push('Body is too long. Maximum 10000 characters allowed.');
    }
    if (forbiddenSpecialChars.test(body)) {
      errors.push('Body contains forbidden special characters (!@#$%^&*+=<>{}[\\]|`~). Only letters, numbers, spaces, and basic punctuation (.,?()-:;\'"/) are allowed.');
    }
  }
  
  // Validate tags
  if (tags && Array.isArray(tags)) {
    for (let i = 0; i < tags.length; i++) {
      const tag = tags[i];
      if (typeof tag === 'string') {
        if (tag.length > 100) {
          errors.push('Tag "' + tag + '" is too long. Maximum 100 characters allowed per tag.');
        }
        if (forbiddenSpecialChars.test(tag)) {
          errors.push('Tag "' + tag + '" contains forbidden special characters (!@#$%^&*+=<>{}[]\\|`~). Only letters, numbers, spaces, and basic punctuation (.,?()-:;\'"/) are allowed.');
        }
      }
    }
  }
  
  return errors;
}

export async function createArticle(req, res){
  try {
    if (req.user.role !== 'agriOfficer') {
      res.status(403).json({
        message: 'Only Agri Officer can publish government articles',
      })
      return 
    }

    // Validate title, description, body, and tags for special characters
    const { title, description, body, tags } = req.body;
    const validationErrors = validateArticleTextFields(title, description, body, tags);
    
    if (validationErrors.length > 0) {
      return res.status(400).json({
        message: 'Content validation failed',
        errors: validationErrors
      });
    }

    let imageUrl = null;
    let imageFilename = null;

    // Handle image upload if file is provided
    if (req.file) {
      try {
        const uploadResult = await azureContentBlobService.uploadArticleImage(req.file);
        imageUrl = uploadResult.url;
        imageFilename = uploadResult.fileName;
      } catch (uploadError) {
        return res.status(400).json({
          message: 'Failed to upload image',
          error: uploadError.message
        });
      }
    }

    // Create article data
    const articleData = {
      ...req.body,
      image: imageUrl,
      image_filename: imageFilename
    };

    const article = new ArticleContent(articleData);
    await article.save();

    res.status(201).json({
      message: 'Government article published successfully',
      article,
    });
  } catch (error) {
    // Clean up uploaded image if article creation fails
    if (imageFilename) {
      try {
        await azureContentBlobService.deleteArticleImage(imageFilename);
      } catch (cleanupError) {
        console.error('Failed to cleanup uploaded image:', cleanupError);
      }
    }

    if (error.code === 11000) {
        res.status(400).json({ 
        error: 'An article with this title already exists' 
      })
      return 
    }
    res.status(500).json({ 
        error: 'Failed to publish article' 
    })
  }
};


export async function getAllArticles(req, res){
  try {
    const articles = await ArticleContent
      .find({ status: 'active' })
      .sort({ publish_date: -1 });
    
    res.json({ 
      list: articles 
    });

  } catch (err) {
    res.status(500).json({ 
      error: err.message 
    });
  }
};

export async function searchArticles(req, res){
  try {
    const { name } = req.params;
    
    if (!name || name.trim() === '') {
      return res.status(400).json({ 
        message: 'Search term is required' 
      });
    }

    const searchRegex = new RegExp(name, 'i');
    
    const articles = await ArticleContent
      .find({
        status: 'active',
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { body: searchRegex },
          { tags: searchRegex },
          { author: searchRegex },
        ]
      })
      .sort({ publish_date: -1 });

    res.json({ 
      list: articles,
      searchTerm: name,
      resultsCount: articles.length
    });
  } catch (err) {
    res.status(500).json({ 
      error: err.message 
    });
  }
};


export async function updateArticle(req, res){
  try {
    if ( req.user.role !== 'agriOfficer') {
      res.status(403).json({
        message: 'Only Agri Officer can update articles',
      });
      return 
    }

    // Validate title, description, body, and tags for special characters if they are being updated
    const { title, description, body, tags } = req.body;
    const validationErrors = validateArticleTextFields(title, description, body, tags);
    
    if (validationErrors.length > 0) {
      return res.status(400).json({
        message: 'Content validation failed',
        errors: validationErrors
      });
    }

    const article = await ArticleContent.findById(req.params.id);
    if (!article) {
      res.status(404).json({ 
        message: 'Article not found' 
      })
      return 
    }

    let imageUrl = article.image;
    let imageFilename = article.image_filename;
    let oldImageFilename = article.image_filename;

    // Handle new image upload if file is provided
    if (req.file) {
      try {
        const uploadResult = await azureContentBlobService.uploadArticleImage(req.file);
        imageUrl = uploadResult.url;
        imageFilename = uploadResult.fileName;
      } catch (uploadError) {
        return res.status(400).json({
          message: 'Failed to upload new image',
          error: uploadError.message
        });
      }
    }

    // Update article data
    const updateData = {
      ...req.body,
      image: imageUrl,
      image_filename: imageFilename
    };

    Object.assign(article, updateData);
    await article.save();

    // Delete old image if a new one was uploaded
    if (req.file && oldImageFilename) {
      try {
        await azureContentBlobService.deleteArticleImage(oldImageFilename);
      } catch (deleteError) {
        console.error('Failed to delete old image:', deleteError);
        // Don't fail the update if image deletion fails
      }
    }

    res.json({
      message: 'Article updated successfully',
      article,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export async function deleteArticle(req, res){
  try {

    const article = await ArticleContent.findById(req.params.id);
    if (!article) {
      res.status(404).json({ message: 'Article not found' })
      return 
    }

    // Delete associated image if it exists
    if (article.image_filename) {
      try {
        await azureContentBlobService.deleteArticleImage(article.image_filename);
      } catch (deleteError) {
        console.error('Failed to delete article image:', deleteError);
        // Don't fail the deletion if image cleanup fails
      }
    }

    await article.deleteOne();
    res.json({ message: 'Article deleted successfully' });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


export const incrementArticleViews = async (req, res) => {
  try {
    // Optional: Add rate limiting per IP to prevent rapid duplicates
    const clientIP = req.ip || req.connection.remoteAddress;
    const userId = req.user?._id || clientIP;
    
    const article = await ArticleContent.findByIdAndUpdate(
      req.params.id,
      { 
        $inc: { view_count: 1 },
        $set: { last_viewed: new Date() }
      },
      { new: true }
    );

    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }

    res.json({
      message: "Article view recorded successfully",
      article,
      totalViews: article.view_count
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

//getArticleById function
export async function getArticleById(req, res) {
  try {
    const article = await ArticleContent.findById(req.params.id);
    if (!article) {
      return res.status(404).json({ message: 'Article not found' });
    }
    res.json(article);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}