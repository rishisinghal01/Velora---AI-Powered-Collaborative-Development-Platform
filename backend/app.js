import cookieParser from 'cookie-parser';
import express from 'express'
import morgan from 'morgan'
import connect from './database/db.js';
import userRoutes from './routes/user.routes.js'
import cors from 'cors'
import aiRoutes from './routes/ai.routes.js'
const app=express();
import projectRoutes from './routes/project.routes.js'
connect();
app.use(cors());
app.use(morgan('dev'));
app.use(express.json())
app.use(cookieParser());
app.use("/users",userRoutes);
app.use('/ai',aiRoutes);
app.use('/projects',projectRoutes);
app.use(express.urlencoded({extended:true}))
app.get("/",function(req,res){
    res.send("hey");
})

export default app