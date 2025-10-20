import express from 'express';
import { createReview, getAllReviews, getReviewsByTarget, updateReview, deleteReview, getAverageRating, } from '../controllers/reviewController.js';
import { authenticateUser,adminOnly,agriOfficerOnly,adminOrOfficer} from '../middleware/auth.js';

const reviewRouter = express.Router();

reviewRouter.post("/", authenticateUser, createReview);
reviewRouter.get("/", getAllReviews);
reviewRouter.get("/target/:targetType", getReviewsByTarget);
reviewRouter.get("/target/:targetType/:targetId", getReviewsByTarget);
reviewRouter.get('/average/:targetId', authenticateUser, getAverageRating);
reviewRouter.put("/:reviewId", authenticateUser, updateReview);
reviewRouter.delete("/:reviewId", authenticateUser, deleteReview);

export default reviewRouter;
