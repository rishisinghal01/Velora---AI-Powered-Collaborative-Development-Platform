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
app.use(express.json({ limit: '50mb' }))
app.use(cookieParser());
app.use("/users",userRoutes);
app.use('/ai',aiRoutes);
app.use('/projects',projectRoutes);
app.use(express.urlencoded({extended:true, limit: '50mb'}))
import fs from 'fs';
if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
}

app.use('/uploads', (req, res, next) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
}, express.static('uploads'));

app.get("/",function(req,res){
    res.send("hey");
})

export default app