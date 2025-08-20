import express from 'express'
import { CreateUser, LoginUser } from '../controllers/userController.js'

const UserRouter = express.Router();

UserRouter.post("/",CreateUser);
UserRouter.post("/login",LoginUser);

export default UserRouter;