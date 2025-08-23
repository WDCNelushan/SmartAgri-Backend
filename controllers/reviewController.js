import Review from '../models/reviews.js'

//Create a review
export async function createReview(req, res){
    try {
        const review = new Review(req.body);
        await review.save();
        res.json({
            message: "Review created successfully"
        });
    } catch(error){
        res.status(400).json({
            message: error.message
        });
    }
}

//Get all reviews
export async function getAllReviews(req, res){
    try{
        const reviewList = await Review.find();
        res.json({
            list: reviewList
        });
    } catch(error){
        res.status(400).json({
            message: error.message
        });
    }
}

//Get reviews by target(Farmer / Driver / System)
export async function getReviewsByTarget(req, res){
    const targetId = req.params.targetId;

    Review.find({targetId: targetId})
        .then((reviews) => {
            if(reviews.length === 0) {
                res.json({
                    message: "No reviews found"
                });
            } else {
                res.json({
                    list: reviews
                });
            }
        })
        .catch((error) => {
            res.status(400).json ({
                message: error.message
            });
        });
}

//Update a erview by its ID
export async function updateReview(req, res){
    const reviewId = req.params.reviewId;
    const updateData = req.body;

    Review.updateOne({_id: reviewId}, updateData)
        .then(() => {
            res.json({
                message: "Review updated successfully"
            })
        })
        .catch((error) => {
            res.status(400).json({
                message: error.message
            });        
        })
}

//Delete a review by its ID
export async function deleteReview(req, res) {
    try {
        await Review.deleteOne({_id: req.params.reviewId});
        res.json({
            message: "Review deleted successfully"
        });
    } catch(error) {
        res.status(400).json({
            message: error.message
        });
    }
}