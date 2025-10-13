import express from 'express';
import bodyParser from 'body-parser';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import cors from "cors";
import { createServer } from 'http';
import { initializeSocket } from './socket/socketManager.js';
import NotificationService from './services/notificationService.js';
import cron from 'node-cron';

// Import routes
import cropRouter from './routes/cropRouter.js';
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
import notificationRouter from './routes/notificationRouter.js';
import notificationTestRouter from './routes/notificationTestRouter.js';
import driverRouter from './routes/driverRouter.js';
import tipRouter from './routes/tipRouter.js';
import aboutUsRouter from './routes/aboutUsRouter.js';

dotenv.config();

const app = express();
const server = createServer(app);

// Initialize Socket.IO
initializeSocket(server);

app.use(cors({
    origin: ["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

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
app.use("/api/controlprice",addControlPriceRouter);
app.use("/api/videos", videoRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/notification-test", notificationTestRouter);
app.use("/api/drivers", driverRouter);
app.use("/api/articles", articleRouter);
app.use("/api/tips", tipRouter);
app.use("/api/aboutus", aboutUsRouter);
app.use("/api/users", UserRouter);
app.use("/api/orders",orderRouter);




// Schedule notification cleanup every day at midnight
cron.schedule('0 0 * * *', async () => {
    try {
        await NotificationService.cleanupExpiredNotifications();
        console.log('Daily notification cleanup completed');
    } catch (error) {
        console.error('Error in scheduled notification cleanup:', error);
    }
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log('Real-time notifications enabled via Socket.IO');
    console.log('Scheduled tasks initialized');
});