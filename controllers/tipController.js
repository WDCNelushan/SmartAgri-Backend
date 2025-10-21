import Tip from "../models/tips.js";
import azureContentBlobService from '../services/azureContentBlobService.js';

export async function createTips(req,res){
  try{
    //agriofficer only can create a tip
    if(req.user.role !== 'agriOfficer'){
        res.status(403).json({
            message: "Only Agri Officer can create tips"
        })
        return
    }

    let imageUrl = null;
    let imageFilename = null;

    // Handle image upload - required for tips
    if (!req.file) {
      return res.status(400).json({
        message: 'Image is required for tip content'
      });
    }

    try {
      const uploadResult = await azureContentBlobService.uploadTipImage(req.file);
      imageUrl = uploadResult.url;
      imageFilename = uploadResult.fileName;
    } catch (uploadError) {
      return res.status(400).json({
        message: 'Failed to upload tip image',
        error: uploadError.message
      });
    }

    // Create tip data
    const tipData = {
      ...req.body,
      image: imageUrl,
      image_filename: imageFilename
    };

    const tip = new Tip(tipData);
    await tip.save();
    
    res.status(201).json({
        message: "New tip created successfully",
        tip
    })

  }catch(error){
    // Clean up uploaded image if tip creation fails
    if (imageFilename) {
      try {
        await azureContentBlobService.deleteTipImage(imageFilename);
      } catch (cleanupError) {
        console.error('Failed to cleanup uploaded image:', cleanupError);
      }
    }

    res.status(500).json({
      error: error.message
    });
  }    
};


export async function getAllTips(req, res) {
  try {
    const tips = await Tip
      .find({ status: 'active' })
      .select('_id title')    // only return id and title
      .sort({ publish_date: -1 });

    res.json({ 
      list: tips 
    });

  } catch (err) {
    res.status(500).json({ 
      message: 'Error fetching tips' 
    });
  }
}

export async function getTipsByCategory(req, res) {
  try {
    const { category } = req.params;  // /api/tips/category/:category
    const userId = req.user?._id;

    if (!category || category.trim() === '') {
      return res.status(400).json({ message: 'Category is required' });
    }

    const tips = await Tip
      .find({ 
        status: 'active', 
        category: category 
      })
      .sort({ publish_date: -1 });

    res.json({ 
      list: tips.map(tip => ({
        ...tip.toObject(),
        isLiked: userId ? tip.liked_users.some(id => id.toString() === userId.toString()) : false
      }))
    });

  } catch (err) {
    console.log(err)
    res.status(500).json({ message: 'Error fetching tips by category' });
  }
}


export async function deleteTip(req, res){
  try {
    
    const tip = await Tip.findById(req.params.id);

    if (!tip){ 
        res.status(404).json({ 
            message: "Tip not found" 
        })
        return
    };    

    // Delete associated image if it exists
    if (tip.image_filename) {
      try {
        await azureContentBlobService.deleteTipImage(tip.image_filename);
      } catch (deleteError) {
        console.error('Failed to delete tip image:', deleteError);
        // Don't fail the deletion if image cleanup fails
      }
    }

    await tip.deleteOne();
    res.json({ message: "Tip deleted successfully" });
    
  } catch (err) {
    res.status(500).json({ 
        error: err.message 
    });
  }
};


export async function updateTip(req, res){
  try {
    // Only Agri Officer can update
    if(req.user.role !== "agriOfficer") {
        res.status(403).json({ 
            message: "agriofficer only can update. You cannot update this tip" 
        })
        return
    };

    const tip = await Tip.findById(req.params.id);

    if (!tip){ 
        res.status(404).json({ 
            message: "Tip not found" 
        })
        return
    };    

    let imageUrl = tip.image;
    let imageFilename = tip.image_filename;
    let oldImageFilename = tip.image_filename;

    // Handle new image upload if file is provided
    if (req.file) {
      try {
        const uploadResult = await azureContentBlobService.uploadTipImage(req.file);
        imageUrl = uploadResult.url;
        imageFilename = uploadResult.fileName;
      } catch (uploadError) {
        return res.status(400).json({
          message: 'Failed to upload new tip image',
          error: uploadError.message
        });
      }
    }

    // Update tip data
    const updateData = {
      ...req.body,
      image: imageUrl,
      image_filename: imageFilename
    };

    Object.assign(tip, updateData);
    await tip.save();

    // Delete old image if a new one was uploaded
    if (req.file && oldImageFilename) {
      try {
        await azureContentBlobService.deleteTipImage(oldImageFilename);
      } catch (deleteError) {
        console.error('Failed to delete old tip image:', deleteError);
        // Don't fail the update if image deletion fails
      }
    }
    
    res.json({
      message: "Tip updated successfully",
      tip
    });

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};


//getTipId function
export async function getTipById(req, res) {
  try {
    const tip = await Tip.findById(req.params.id);
    if (!tip) {
      return res.status(404).json({ message: 'Tip not found' });
    }
    res.json(tip);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function incrementTipLikes(req, res){
  try {
    const tip = await Tip.findById(req.params.id);
    const userId = req.user._id;

    if (!tip) {
      return res.status(404).json({ message: "Tip not found" });
    }

    // Check if user already liked this tip
    const userIndex = tip.liked_users?.findIndex(id => id.toString() === userId.toString());
    
    if (userIndex > -1) {
      // User already liked - remove the like
      tip.liked_users.splice(userIndex, 1);
      tip.likes_count = tip.liked_users.length;
    } else {
      // User hasn't liked - add the like
      tip.liked_users.push(userId);
      tip.likes_count = tip.liked_users.length;
    }

    await tip.save();

    res.json({
      message: userIndex > -1 ? "Like removed successfully" : "Like added successfully",
      tip,
      isLiked: userIndex === -1,
      totalLikes: tip.likes_count
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};