import Tip from "../models/tips.js";

export async function createTips(req,res){
  try{
    //agriofficer only can create a tip
    if(req.user.role !== 'agriOfficer'){
        res.status(403).json({
            message: "Only Agri Officer can create tips"
        })
        return
    }

    const tip = new Tip(req.body);
    await tip.save();
    
    res.status(201).json({
        message: "New tip created successfully"
    })

  }catch(error){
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
      list: tips 
    });

  } catch (err) {
    res.status(500).json({ message: 'Error fetching tips by category' });
  }
}

// export async function searchTips(req, res) {
//   try {
//     const { term } = req.params;  // /api/tips/search/:term

//     if (!term || term.trim() === '') {
//       return res.status(400).json({ message: 'Search term is required' });
//     }

//     const searchRegex = new RegExp(term, 'i');

//     const tips = await Tip
//       .find({ 
//         status: 'active',
//         $or: [
//           { title: searchRegex },
//           { tip_text: searchRegex },
//           { tags: searchRegex }
//         ]
//       })
//       .sort({ publish_date: -1 });

//     res.json({ list: tips });

//   } catch (err) {
//     console.error("Search error:", err);
//     res.status(500).json({ message: 'Error searching tips' });
//   }
// }


export async function deleteTip(req, res){
  try {
    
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

    Object.assign(tip, req.body);
    await tip.save();
    
    res.json({
      message: "Tip updated successfully"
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
    const tip = await Tip.findByIdAndUpdate(
      req.params.id,
      { $inc: { likes_count: 1 } },
      { new: true }
    );

    if (!tip) {
      return res.status(404).json({ message: "Tip not found" });
    }

    res.json(tip);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};