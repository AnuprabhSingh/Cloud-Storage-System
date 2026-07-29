import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import fileRoute from './routes/fileRoute.js';
import directoryRoute from './routes/directoryRoute.js';
import userRoutes from './routes/userRoutes.js';
import authRoutes from './routes/authRoutes.js';
import CheckAuth from './middlewares/authMiddleware.js';
// import { connectDB } from './config/db.js';
import { connectDB } from './config/db.js';

    await connectDB();
// console.log(db.databaseName);
const secretKey = "anuprabh"
const app = express();

app.use(cookieParser(secretKey));

app.use(cors(
    {origin: ["http://localhost:5173", "http://192.168.29.242:5173"],
    credentials: true,}
))

app.use(express.json())

app.use((err,req,res,next)=>{
    res.status(err.status|| 500).json({
        error: "something went wrong!!!",
    })
}
)

// app.use((req, res, next) => {
//     req.db = db;  // Share the single DB connection
//     next();
// });

app.use("/directory",CheckAuth ,directoryRoute)
app.use("/user",userRoutes)
app.use("/file",CheckAuth,fileRoute)
app.use("/auth",authRoutes)





app.listen(80,'::',()=>{
    console.log("Server is running on port 80");
})


