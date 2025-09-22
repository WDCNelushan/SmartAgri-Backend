import VideoContent from '../models/videoContent.js';

export async function createVideo(req, res){
  try {
    // Only agriofficer can create
    if (req.user.role !== 'agriOfficer') {
      res.status(403).json({
        message: 'Only Agri Officer can upload tutorial videos'
      })
      return
    }

    const video = new VideoContent(req.body);
    await video.save();

    res.status(201).json({
      message: 'Tutorial video created successfully',
      video,
    })

  } catch (error) {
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

    const video = await VideoContent.findById(req.params.id);
    if (!video) {
      res.status(404).json({
         message: 'Video not found' 
        })
      return  
    }

    //update the content
    Object.assign(video, req.body);
    await video.save();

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