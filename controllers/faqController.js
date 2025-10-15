import FAQ from "../models/faqs.js";
import NotificationService from "../services/notificationService.js";

//Create FAQ
export async function createFAQ(req, res){
    try{
        const faq = new FAQ(req.body);
        await faq.save();

        // Send notification to all users about new FAQ
        try {
            await NotificationService.notifyNewFAQ(
                {
                    _id: faq._id,
                    question: faq.question,
                    category: faq.category
                },
                req.user
            );
        } catch (notificationError) {
            console.error('Error sending new FAQ notification:', notificationError);
            // Don't fail the FAQ creation if notification fails
        }

        res.json({
            message: "FAQ created successfully"
        });
    } catch(error){
        res.status(400).json({
            message: error.message
        });
    }
}

// ✅ Get ALL FAQs (no search)
// export async function getAFAQs(req, res) {
//   try {
//     const faqList = await FAQ.find({});
//     res.json(faqList);
//   } catch (error) {
//     res.status(500).json({
//       message: error.message
//     });
//   }
// }
// controllers/faqController.js

// ✅ Unified handler — handles both /api/faqs and /api/faqs?search=term
export async function getFAQs(req, res) {
  try {
    const { search } = req.query;
    let query = {};

    if (search) {
      query = {
        $or: [
          { question: { $regex: search, $options: 'i' } },
          { answer: { $regex: search, $options: 'i' } }
        ]
      };
    }

    const faqList = await FAQ.find(query);
    res.json(faqList);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
}


// ✅ Search FAQs only (requires search term)
export async function searchFAQs(req, res) {
  try {
    const { search } = req.query;

    if (!search || typeof search !== 'string' || search.trim() === '') {
      return res.status(400).json({
        message: "Search term is required"
      });
    }

    const query = {
      $or: [
        { question: { $regex: search, $options: 'i' } },
        { answer: { $regex: search, $options: 'i' } }
      ]
    };

    const faqList = await FAQ.find(query);
    res.json(faqList);
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
}

//Get FAQ by ID
export async function getFAQById(req, res){
    try{
        const faq = await FAQ.findById(req.params.faqId);
        if(!faq){
            return res.status(404).json({
                message: "FAQ not found"
            });
        }
        res.json(faq);
    } catch(error){
        res.status(400).json({
            message: error.message
        });
    }
}

//Update FAQ
export async function updateFAQ(req, res){
    try{
        const updatedFAQ = await FAQ.findByIdAndUpdate(
            req.params.faqId, 
            req.body, 
            { new: true }
        );

        if (!updatedFAQ) {
            return res.status(404).json({ message: "FAQ not found" });
        }

        // Send notification to all users about FAQ update
        try {
            await NotificationService.notifyFAQUpdated(
                {
                    _id: updatedFAQ._id,
                    question: updatedFAQ.question,
                    category: updatedFAQ.category
                },
                req.user
            );
        } catch (notificationError) {
            console.error('Error sending FAQ updated notification:', notificationError);
            // Don't fail the FAQ update if notification fails
        }

        res.json({message: "FAQ updated successfully"});
    } catch(error){
        res.status(400).json({
            message: error.message
        });
    }
}

//Delete FAQ
export async function deleteFAQ(req, res){
    try{
        await FAQ.deleteOne({_id: req.params.faqId});
        res.json({message: "FAQ deleted successfully"});
    } catch(error){
        res.status(400).json({
            message: error.message
        });
    }
}