import Review from "../models/reviews.js";
import User from "../models/users.js";

//Create a review
export async function createReview(req, res) {
  try {
    const { targetType } = req.body;

    // Get reviewer ID from token (set by authenticateUser middleware)
    const reviewer = req.user.id;

    if (!reviewer) {
      return res.status(401).json({
        success: false,
        message: "Authentication failed: invalid user data in token",
      });
    }

    // Check reviewer exists
    const userExists = await User.findById(reviewer);
    if (!userExists) {
      return res.status(400).json({ message: "Reviewer not found" });
    }

    // Only buyers can review farmers or drivers
    if (
      (targetType === "farmer" || targetType === "driver") &&
      userExists.role !== "buyer"
    ) {
      return res
        .status(403)
        .json({ message: "Only buyers can review farmers or drivers" });
    }

     // Check for duplicate reviews
        const existingReview = await Review.findOne({
            reviewer: reviewer,
            targetType: targetType,
            targetId: targetType === "system" ? null : targetId
        });

        if (existingReview) {
            return res.status(400).json({
                success: false,
                message: "You have already reviewed this target"
            });
        }

    const review = new Review({
      ...req.body, 
      reviewer: reviewer
    });
    // reviewer: reviewer
    //await review.save();

     // Save and populate in one step
    const savedReview = await review.save();
    await savedReview.populate('reviewer', 'name email role');

    // const populatedReview = await Review.findById(review._id).populate('reviewer', 'firstName lastName email role');

    res.json({
      message: "Review created successfully",
      review: savedReview
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
}

// Get all reviews
export async function getAllReviews(req, res) {
  try {
    const reviewList = await Review.find();
    res.json({
      list: reviewList,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
}

//Get reviews by target(Farmer / Driver / System)
export async function getReviewsByTarget(req, res) {
  //const targetId = req.params.targetId;
  const { targetType, targetId } = req.params;
  let filter = { targetType };

  // Only add targetId if it was actually provided
  if (targetId) {
    filter.targetId = targetId;
  }

  Review.find(filter)
    .then((reviews) => {
      if (reviews.length === 0) {
        res.json({
          message: "No reviews found",
        });
      } else {
        res.json({
          list: reviews,
        });
      }
    })
    .catch((error) => {
      res.status(400).json({
        message: error.message,
      });
    });
}

// Update a review by its ID
export async function updateReview(req, res) {
  const reviewId = req.params.reviewId;
  const updateData = req.body;

  Review.updateOne({ _id: reviewId }, updateData)
    .then(() => {
      res.json({
        message: "Review updated successfully",
      });
    })
    .catch((error) => {
      res.status(400).json({
        message: error.message,
      });
    });
}

//Delete a review by its ID
export async function deleteReview(req, res) {
  try {
    await Review.deleteOne({ _id: req.params.reviewId });
    res.json({
      message: "Review deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
}
