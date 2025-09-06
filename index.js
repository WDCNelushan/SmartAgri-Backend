import express from 'express';
import bodyParser from 'body-parser';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import cropRouter from './routes/cropRouter.js';
import UserRouter from './routes/userRouter.js';
import OfficerRouter from './routes/officerRouter.js';
import addControlPriceRouter from './routes/ControlPriceRouter.js';
import reviewRouter from './routes/reviewRouter.js';
import faqRouter from './routes/faqRouter.js';
import ticketRouter from "./routes/ticketRouter.js";
import contactUsRouter from "./routes/contactUsRouter.js";


dotenv.config();

const app = express();

const mongoUrl = process.env.MONGO_DB_URI;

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

app.listen(5000,
    ()=>{
        console.log('Server is running on port 5000')
    }
)