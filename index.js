import express from 'express';
import bodyParser from 'body-parser';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import cropRouter from './routes/cropRouter.js';
import cors from "cors";
import UserRouter from './routes/userRouter.js';
import OfficerRouter from './routes/officerRouter.js';
import reviewRouter from './routes/reviewRouter.js';
import faqRouter from './routes/faqRouter.js';
import ticketRouter from "./routes/ticketRouter.js";
import contactUsRouter from "./routes/contactUsRouter.js";
import addControlPriceRouter from './routes/ControlPriceRouter.js';
import videoRouter from './routes/videoRouter.js';
import articleRouter from './routes/articleRouter.js';
import orderRouter from './routes/orderRouter.js';
import driverRouter from './routes/driverRouter.js';
import tipRouter from './routes/tipRouter.js';
import aboutUsRouter from './routes/aboutUsRouter.js';
import notificationRouter from './routes/notificationRouter.js';



dotenv.config();

const app = express();

app.use(cors());

const mongoUrl = process.env.MONGO_DB_URI;

app.use(cors())

mongoose.connect(mongoUrl,{});
const connection = mongoose.connection;

connection.once("open",()=>{
    console.log("Database connected")
})

app.use(bodyParser.json());
app.use("/api/crops", cropRouter);
app.use("/api/users",UserRouter);
app.use("/api/officers",OfficerRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/faqs", faqRouter);
app.use("/api/tickets", ticketRouter);
app.use("/api/contactUs", contactUsRouter)
app.use("/api/controlprice",addControlPriceRouter);
app.use("/api/videos", videoRouter);
app.use("/api/drivers", driverRouter);
app.use("/api/articles", articleRouter);
app.use("/api/tips", tipRouter);
app.use("/api/aboutus", aboutUsRouter);
app.use("/api/users", UserRouter);
app.use("/api/orders",orderRouter);
app.use("/api/notifications", notificationRouter);




app.listen(5000,
    ()=>{
        console.log('Server is running on port 5000')
    }
)