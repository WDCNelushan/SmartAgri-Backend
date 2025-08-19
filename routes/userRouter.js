import express from 'express'
import { CreateUser } from '../controllers/userController.js'

const UserRouter = express.Router();

UserRouter.post("/",CreateUser);

export default UserRouter;