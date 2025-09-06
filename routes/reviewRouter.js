import express from 'express';
import { createReview, getAllReviews, getReviewsByTarget, updateReview, deleteReview } from '../controllers/reviewController.js';
import { authenticateUser} from '../middleware/auth.js';

const reviewRouter = express.Router();

reviewRouter.post("/", authenticateUser, createReview);
reviewRouter.get("/", getAllReviews);
reviewRouter.get("/target/:targetType", getReviewsByTarget);
reviewRouter.get("/target/:targetType/:targetId", getReviewsByTarget);
reviewRouter.put("/:reviewId", updateReview);
reviewRouter.delete("/:reviewId", deleteReview);

export default reviewRouter;
