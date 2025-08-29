import Gov_Content from '../models/gov_contents.js';

export async function createContent(req, res) {
  try {

    //agriofficer only can create a content
    if(req.user.role !== 'agriofficer'){
      res.status(403).json({
        message: "Only Agri Officer can create contents"
      })
      return
    } 

    const content = new Gov_Content(req.body);
    await content.save();

    //send response
    res.status(201).json({
        message: "Content created"
    })

  }catch (error) {
    res.status(500).json({ 
      error: err.message 
    });
  }
};


export async function getAllContents(req, res) {
  try {
    //only take active contents
    const filter = { status: "active" };

    // Filter by type
    if (req.query.type) {
      filter.type = req.query.type;
    }

    // Filter by category
    if (req.query.category) {
      filter.category = req.query.category;
    }

    // Filter by search 
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, "i"); // case-insensitive
      filter.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { tags: searchRegex },
      ];
    }

    // Fetch contents and new content first taken
    const contents = await Gov_Content.find(filter).sort({ publish_date: -1 });

    // Send response
    res.json({
      list: contents
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}


export async function updateContent(req, res){
  try {

    // Only Agri Officer can update
    if(req.user.role !== "agriofficer") {
        res.status(403).json({ 
            message: "agriofficer only can update. You cannot update this content" 
        })
        return
    };

    const Content = await Gov_Content.findById(req.params.id);
    //check whether if content exist
    if (!Content){
        res.status(404).json({ 
            message: 'Content not found' 
        })
        return
    }
    
    //update the content 
    Object.assign(Content, req.body);
    await Content.save();
    res.json({
      message: "Tip deleted successfully" 
    });

  } catch (err) {
    res.status(500).json({ 
        error: err.message 
    });
  }
};


export async function deleteContent(req, res){
  try {

     // Only Admin or Agri Officer can delete
    if(req.user.role !== "admin" && req.user.role !== "agriofficer") {
        res.status(403).json({ 
            message: "admin and agriofficer can only delete. You cannot delete this content" 
        })
        return
    };

    const content = await Gov_Content.findById(req.params.id);

    if (!content){
      res.status(404).json({ 
        message: 'Content not found' 
      })
      return
    }
    
    await content.deleteOne();
    res.json({ 
        message: 'Content deleted successfully'
    });
    

  } catch (err){
    res.status(500).json({ 
        error: err.message 
    });
  }
};


export async function incrementViews(req, res){
  try {
    const incrementViews = await Gov_Content.findByIdAndUpdate(
      req.params.id,
      { $inc: { views_count: 1 } },
      { new: true }
    );

    if (!incrementViews){
        res.status(404).json({ 
            message: 'Content not found' 
        })
        return
    } 
    else{
        res.json(incrementViews);
    }

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};









