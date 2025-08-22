import express from 'express';
import { createReview, getAllReviews, getReviewsByTarget, updateReview, deleteReview } from '../controllers/reviewController.js';

const reviewRouter = express.Router();

reviewRouter.post("/",createReview);
reviewRouter.get("/", getAllReviews);
reviewRouter.get("/target/:targetId", getReviewsByTarget);
reviewRouter.put("/:reviewId", updateReview);
reviewRouter.delete("/:reviewId", deleteReview);

export default reviewRouter;
