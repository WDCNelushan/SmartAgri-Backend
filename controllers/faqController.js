import FAQ from "../models/faqs.js"

//Create FAQ
export async function createFAQ(req, res){
    try{
        const faq = new FAQ(req.body);
        await faq.save();
        res.json({
            message: "FAQ created successfully"
        });
    } catch(error){
        res.status (400).json({
            message: error.message
        });
    }
}

//Get all FAQs
export async function getFAQs(req, res){
    try {
        const faqList = await FAQ.find();
        res.json({
            list: faqList
        });
    } catch(error){
        res.status(400).json({
            message:error.message
        });
    }
}

//Get FAQ by ID
export async function getFAQById(req, res){
    try{
        const faq = await FAQ.findById(req.params.faqId);
        if(!faq){
            return res.json({message: "FAQ not found"
            });
        }
        res.json({faq});
    } catch(error){
        res.status(400).json({
            messge: error.message
        });
    }
}

//Update FAQ
export async function updateFAQ(req,res){
    try{
        awaitFAQ.updateOne({_id: req.params.faqId}, req.body);
        res.json({message: "FAQ updated successfully"});

    }catch(error){
        res.status(400).json({
            messgae: error.message
        });
    }
}

//Delete FAQ
export async function deleteFAQ(req, res){
    try{
        await FAQ.deleteOne({_id:req.params.faqId});
        res.json({message: "FAQ deleted successfull"});
    } catch(error){
        res.status(400),json({
            message: error.message
        });
    }
}

