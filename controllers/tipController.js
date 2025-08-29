import Tip from "../models/tips.js";

export async function createTips(req,res){
  try{
    //agriofficer only can create a tip
    if(req.user.role !== 'agriofficer'){
        res.status(403).json({
            message: "Only Agri Officer can create tips"
        })
        return
    }

    const tip = new Tip(req.body);
    await tip.save();
    
    res.status(201).json({
        message: "New tip created"
    })

  }catch(error){
    res.status(500).json({
      error: error.message
    });
  }    
};


export async function getAllTips(req, res){
  try {
    const filter = { status: "active" }; // only show active tips

    // Filter by category tabs
    if (req.query.category) {
      filter.category = req.query.category;
    }

    //filter by search option
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, "i"); // case-insensitive
      filter.$or = [
        { title: searchRegex },
        { tip_text: searchRegex },
        { tags: searchRegex },
      ];
    }

    // Fetch tips from database, newest first
    const tips = await Tip.find(filter).sort({ publish_date: -1 });
    res.json(tips);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

export async function deleteTip(req, res){
  try {
    // Only Admin or Agri Officer can delete
    if(req.user.role !== "admin" && req.user.role !== "agriofficer") {
        res.status(403).json({ 
            message: "admin and agriofficer can only delete. You cannot delete this tip" 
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
    if(req.user.role !== "agriofficer") {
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

    Object.assign(tip, req.body);
    await tip.save();
    
    res.json({
      message: "Tip updated successfully"
    });

  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};