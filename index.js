import express from 'express';
import bodyParser from 'body-parser';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import cropRouter from './routes/cropRouter.js';
import gov_contentRouter from './routes/gov_contentRouter.js';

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
app.use("/api/gov_contents", gov_contentRouter);

app.listen(5000,
    ()=>{
        console.log('Server is running on port 5000')
    }
)
