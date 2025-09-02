import Crop from '../models/crops.js';

export async function createCrop(req, res) {
    try{
        // Automatically set farmerId from the authenticated user
        const cropData = {
            ...req.body,
            farmerId: req.user.id
        };
        
        const crop = new Crop(cropData);
        await crop.save();
        res.json({
            message:"crop created"
        })
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}
export async function getCrops(req, res) {

    try{
        const cropList = await Crop.find();
        res.json({
            list: cropList
        })
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
}

export async function deleteCrop(req, res) {
   try{
       await Crop.deleteOne({vegetableId: req.params.vegetableId});
       res.json({
           message: "Crop deleted successfully"
       });
   }catch(error){
       res.status(400).json({
           message: error.message
       });
   }
}

export async function updateCrop(req, res) {
    const cropId = req.params.cropId;
    const updateData = req.body;

    Crop.updateOne({cropId: cropId}, updateData)
    .then(() => {
        res.json({
            message: "Crop updated successfully"
        });
    })
    .catch((error) => {
        res.status(400).json({
            message: error.message
        });
    });

}

export async function getCropById(req, res) {
    const vegetableId = req.params.vegetableId;

    Crop.findOne({vegetableId: vegetableId})
    .then((cropList)=>{
        if(cropList.length == 0){
            res.json({
                message: "Crop not found"
            })
        }else{
            res.json({
                list: cropList
            })
        }
    })
    .catch((error) => {
        res.status(400).json({
            message: error.message
        });
    });
}
