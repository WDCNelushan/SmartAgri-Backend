import VideoContent from '../models/videoContent.js';

export async function createVideo(req, res){
  try {
    // Only agriofficer can create
    if (req.user !== 'agriofficer') {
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


// export async function getAllVideos(req, res){
//   try {
//     const filter = { status: 'active' };

//     // Filter by category
//     if (req.query.category) {
//       filter.category = req.query.category;
//     }

//     // Search by title, description, or tags
//     if (req.query.search) {
//       const searchRegex = new RegExp(req.query.search, 'i');
//       filter.$or = [
//         { title: searchRegex },
//         { description: searchRegex },
//         { tags: searchRegex },
//       ];
//     }

//     const videos = await VideoContent.find(filter).sort({ publish_date: -1 });
//     res.json({ 
//         list: videos 
//     });

//   } catch (err) {
//     res.status(500).json({
//         message: "error"
//     });
//   }
// };

export async function updateVideo(req, res){
  try {
    if (req.user !== 'agriofficer') {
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

    if (req.user !== 'admin' && req.user !== 'agriofficer') {
        res.status(403).json({
        message: 'Only admin or agriofficer can delete videos'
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



export const getAllVideos = async (req, res) => {
  try {
    const videos = await VideoContent
      .find({ status: 'active' })
      .sort({ publish_date: -1 });

    res.json({ list: videos });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching videos' });
  }
};


export const getVideosByCategory = async (req, res) => {
  try {
    const { category } = req.params; // /api/videos/category/:category

    const videos = await VideoContent
      .find({ 
        status: 'active', 
        category: category 
      })
      .sort({ publish_date: -1 });

    res.json({ list: videos });
  } catch (err) {
    res.status(500).json({ message: 'Error fetching videos by category' });
  }
};


export const searchVideos = async (req, res) => {
  try {
    const { search } = req.params; // /api/videos/search/:q

    const searchRegex = new RegExp(search, 'i');

    const videos = await VideoContent
      .find({ 
        status: 'active',
        $or: [
          { title: searchRegex },
          { description: searchRegex },
          { tags: { $in: [searchRegex] } } // ✅ Fixed: proper tag search
        ]
      })
      .sort({ publish_date: -1 });

    res.json({ list: videos });
  } catch (err) {
    res.status(500).json({ message: 'Error searching videos' });
  }
};