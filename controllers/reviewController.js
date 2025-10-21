import Review from "../models/reviews.js";
import User from "../models/users.js";
import mongoose from "mongoose";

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
      ...(targetType !== "system" && { targetId: req.body.targetId }),
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: "You have already reviewed this target",
      });
    }

    const review = new Review({
      ...req.body,
      reviewer: reviewer,
    });

    // Save and populate in one step
    const savedReview = await review.save();
    await savedReview.populate("reviewer", "_id name email role profilePic");

    res.json({
      message: "Review created successfully",
      review: savedReview,
    });
  } catch (error) {
    console.error("CREATE REVIEW ERROR:", error);
    res.status(400).json({
      message: error.message,
    });
  }
}

// Get all reviews
export async function getAllReviews(req, res) {
  try {
    const reviewList = await Review.find()
      .populate("reviewer", "name email role profilePic")
      .populate("targetId", "name email role");
    res.json({
      list: reviewList,
    });
  } catch (error) {
    console.error("GET ALL REVIEWS ERROR:", error);
    res.status(400).json({
      message: error.message,
    });
  }
}

//Get reviews by target(Farmer / Driver / System)
export async function getReviewsByTarget(req, res) {
  const { targetType, targetId } = req.params;
  let filter = { targetType };

  // Only add targetId if it was actually provided
  if (targetId) {
    filter.targetId = targetId;
  }

  try {
    const reviews = await Review.find(filter)
      .populate("reviewer", "_id name email role profilePic")
      .populate("targetId", "name email role")
      .lean();

    if (reviews.length === 0) {
      return res.json({
        message: "No reviews found",
      });
    }

    res.json({
      list: reviews,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
}

export async function updateReview(req, res) {
  try {
    const { reviewId } = req.params;
    const { comment, rating } = req.body;
    const userId = req.user.id;

    console.log("=== UPDATE REVIEW DEBUG ===");
    console.log("Authenticated User:", req.user);
    console.log("User ID from token:", userId);
    console.log("typeof userId:", typeof userId);

    // Find review
    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    if (!review.reviewer) {
      return res
        .status(400)
        .json({ message: "Review has no reviewer assigned" });
    }

    // Check ownership
    if (String(review.reviewer._id) !== String(userId)) {
      return res
        .status(403)
        .json({ message: "Not authorized to edit this review" });
    }

    // Update fields
    if (comment) review.comment = comment;
    if (rating) review.rating = rating;
    review.updatedAt = Date.now();

    const updatedReview = await review.save();
    await updatedReview.populate("reviewer", "_id name email role profilePic");

    res.json({
      message: "Review updated successfully",
      review: updatedReview,
    });
  } catch (error) {
    console.error("UPDATE REVIEW ERROR:", error);
    res.status(400).json({
      message: error.message || "Failed to update review",
    });
  }
}

export async function deleteReview(req, res) {
  try {
    const { reviewId } = req.params;
    const userId = req.user.id;

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    if (!review.reviewer) {
      return res
        .status(400)
        .json({ message: "Review has no reviewer assigned" });
    }

    // Check permissions: reviewer, admin, or agri officer can delete
    const isReviewer = String(review.reviewer._id) === String(userId);
    const isAdmin = req.user.role === "admin";
    const isAgriOfficer = req.user.role === "agriOfficer";

    if (!isReviewer && !isAdmin && !isAgriOfficer) {
      return res.status(403).json({
        success: false,
        message:
          "Not authorized to delete this review. Only the reviewer, admin, or agricultural officer can delete reviews.",
      });
    }

    await Review.deleteOne({ _id: reviewId });

    res.json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.error("DELETE REVIEW ERROR:", error);
    res.status(400).json({
      message: error.message || "Failed to delete review",
    });
  }
}

export async function getAverageRating(req, res) {
  try {
    const { targetId } = req.params;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    // Check if user exists and is farmer/driver
    const user = await User.findById(targetId);
    if (!user || !['farmer', 'driver'].includes(user.role)) {
      return res.status(404).json({
        success: false,
        message: "Farmer or Driver not found"
      });
    }

    // Calculate average rating
    const result = await Review.aggregate([
      {
        $match: {
          targetType: { $in: ['farmer', 'driver'] },
          targetId: new mongoose.Types.ObjectId(targetId)
        }
      },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 }
        }
      }
    ]);

    const avgData = result[0];
    const average = avgData ? parseFloat(avgData.avgRating.toFixed(1)) : 0;
    const count = avgData ? avgData.count : 0;

    return res.json({
      success: true,
      rating: average > 0 ? average : null,
      reviewCount: count
    });

  } catch (error) {
    console.error("Error fetching average rating:", error);
    return res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
}