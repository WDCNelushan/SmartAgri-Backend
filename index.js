import express from 'express';
import bodyParser from 'body-parser';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import cropRouter from './routes/cropRouter.js';
import UserRouter from './routes/userRouter.js';
dotenv.config();

const app = express();

const mongoUrl = process.env.MONGO_DB_URI;

mongoose.connect(mongoUrl,{});
const connection = mongoose.connection;

connection.once("open",()=>{
    console.log("Database connected")
})

app.use((req,res,next)=>{

    const token = req.header("Authorization")?.replace("Bearer ","")

    if(token != null){
        jwt.verify(token, process.env.SECRET,
            (error,decoded)=>{
            if(!error){
                console.log(decoded)
                req.user = decoded
                console.log(token)

            }
        })
    }
    next();
})

app.use(bodyParser.json());
app.use("/api/crops", cropRouter);
app.use("/api/users",UserRouter)

app.listen(5000,
    ()=>{
        console.log('Server is running on port 5000')
    }
)
