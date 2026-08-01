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

// Required for WebContainers to work in production
app.use((req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    next();
});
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

import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.get("/api-status",function(req,res){
    res.send("API is running");
})

if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../frontend/dist')));
    app.get(/(.*)/, (req, res) => {
        res.sendFile(path.resolve(__dirname, '../frontend/dist', 'index.html'));
    });
} else {
    app.get("/",function(req,res){
        res.send("hey");
    })
}
export default app