import Gov_Content from '../models/gov_contents.js';

export async function createContent(req, res) {
    try {
        const content = new Gov_Content(req.body);
        await content.save();
        res.status(201).json({
            message: "Content created"
        })
    } catch (error) {
        res.status(500).json({ 
            error: err.message 
        });
    }
};


export async function getAllContents(req, res){
    try {
        const filter = {};

        if (req.query.type) filter.type = req.query.type;
        if (req.query.category) filter.category = req.query.category;
        if (req.query.search) {
            filter.$or = [
            { title: { $regex: req.query.search, $options: 'i' } },
            { description: { $regex: req.query.search, $options: 'i' } },
            { tags: { $regex: req.query.search, $options: 'i' } },
            ];
        }
        const contents = await Content.find(filter).sort({ publish_date: -1 });
        res.json(contents);
    } catch (err) {
    res.status(500).json({ error: err.message });
    }
};

export async function updateContent(req, res){
  try {
    const updatedContent = await Content.findByIdAndUpdate(
      req.params.id, req.body, {new: true}
    );

    if (!updatedContent){
        res.status(404).json({ 
            message: 'Content not found' 
        })
        return
    }
    else{
        res.json(updatedContent);
    }

  } catch (err) {
    res.status(500).json({ 
        error: err.message 
    });
  }
};


export async function deleteContent(req, res){
  try {
    const deletedContent = await Content.findByIdAndDelete(req.params.id);

    if (!deletedContent){
        res.status(404).json({ 
            message: 'Content not found' 
        })
        return
    }
    else{
        res.json({ 
            message: 'Content deleted successfully'
        });
    }

  } catch (err){
    res.status(500).json({ 
        error: err.message 
    });
  }
};


export async function incrementViews(req, res){
  try {
    const incrementViews = await Content.findByIdAndUpdate(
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

//Search contents (by keyword)
exports.searchContents = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.status(400).json({ message: 'Search query is required' });

    const contents = await Content.find({
      $or: [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { tags: { $regex: q, $options: 'i' } },
      ],
    });
    res.json(contents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

//Get contents by category
exports.getContentsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const contents = await Content.find({ category });
    res.json(contents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};





