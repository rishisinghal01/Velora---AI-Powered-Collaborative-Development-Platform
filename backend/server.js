import 'dotenv/config.js';
import http from 'http';
import app from './app.js';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import projectModel from './models/project.model.js'
import { generateResult } from './Services/ai.service.js';
const port = process.env.PORT || 3000;
const server = http.createServer(app);
const io = new Server(server,{
    cors:'*',  
});

io.use(async (socket, next) => {
  try {
    const projectId=socket.handshake.query.projectId;
    if(!mongoose.Types.ObjectId.isValid(projectId)){
        return next(Error("Invalid projectid"))
    }
    socket.project =await projectModel.findById(projectId);
    const token = socket.handshake.auth?.token || socket.handshake.authorization?.split(' ')[1];
    if (!token) return next(new Error("Authorization Error"));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded) return next(new Error("Authorization Error"));

    socket.user = decoded;
    next();
  } catch (err) {
    next(err);
  }
});

io.on('connection', (socket) => {
  console.log('A user connected');
  socket.roomid=socket.project._id.toString();
   socket.join(socket.roomid);
  socket.on("project-message", async (data) => {
  const message = data.message;
  const aiIsPresentINMessage = message.includes("@ai");

  if (aiIsPresentINMessage) {
    const prompt = message.replace("@ai", "").trim();
    const result = await generateResult(prompt);

    // send AI response back to the sender
    io.to(socket.roomid).emit('project-message',{message:result,
        sender:{
            _id:'ai',
            email:'Ai'
        }
    })
    return; // stop further broadcast
  }

  // if not AI, broadcast to others
  socket.broadcast.to(socket.roomid).emit("project-message", data);
});


  socket.on('disconnect', () => {
    console.log('A user disconnected');
    socket.leave(socket.roomid)
  });
});

server.listen(port, () => {
  console.log(`Server is running in port ${port}`);
});
