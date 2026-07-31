import './config.js';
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

app.set('io', io);

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.authorization?.split(' ')[1];
    if (!token) return next(new Error("Authorization Error"));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded) return next(new Error("Authorization Error"));

    socket.user = decoded;

    const projectId = socket.handshake.query.projectId;
    if (projectId && projectId !== 'undefined') {
        if(!mongoose.Types.ObjectId.isValid(projectId)){
            return next(Error("Invalid projectid"))
        }
        socket.project = await projectModel.findById(projectId);
        if (!socket.project) {
            return next(new Error("Project not found"));
        }
    }
    
    next();
  } catch (err) {
    next(err);
  }
});

const roomUsers = new Map(); // roomId -> Map(socket.id -> user)

io.on('connection', (socket) => {
  console.log('A user connected');
  
  if (socket.project) {
      socket.roomid = socket.project._id.toString();
      socket.join(socket.roomid);

      if (!roomUsers.has(socket.roomid)) {
          roomUsers.set(socket.roomid, new Map());
      }
      
      roomUsers.get(socket.roomid).set(socket.id, {
          _id: socket.user.id || socket.user._id,
          email: socket.user.email
      });

      // Emit unique online users
      const uniqueUsers = Array.from(new Map(Array.from(roomUsers.get(socket.roomid).values()).map(u => [u._id, u])).values());
      
      // Use a slight timeout to ensure the client's listener is registered
      setTimeout(() => {
          io.to(socket.roomid).emit("online-users", uniqueUsers);
      }, 100);
  }

  socket.on("project-message", async (data) => {
    try {
      const message = data.message;
      if (!message) return;

      // Save user's message to DB
      await projectModel.findByIdAndUpdate(socket.roomid, {
          $push: { messages: data }
      });

      // unconditionally broadcast to others so they can see the user's prompt
      socket.broadcast.to(socket.roomid).emit("project-message", data);

      const aiIsPresentINMessage = typeof message === 'string' && message.includes("@ai");

      if (aiIsPresentINMessage) {
        const prompt = message.replace("@ai", "").trim();
        
        let result;
        try {
          const project = await projectModel.findById(socket.roomid);
          const currentFileTree = project.fileTree || {};
          
          let aiPrompt = prompt;
          if (Object.keys(currentFileTree).length > 0) {
              const condenseTree = (tree) => {
                  const newTree = JSON.parse(JSON.stringify(tree));
                  const walk = (node) => {
                      Object.keys(node || {}).forEach(key => {
                          if (node[key].file && typeof node[key].file.contents === 'string') {
                              if (node[key].file.contents.length > 500) {
                                  node[key].file.contents = node[key].file.contents.substring(0, 500) + "\n...[TRUNCATED TO SAVE TOKENS]";
                              }
                          } else if (node[key].directory) {
                              walk(node[key].directory);
                          }
                      });
                  };
                  walk(newTree);
                  return newTree;
              };
              const condensedTree = condenseTree(currentFileTree);
              
              aiPrompt = `[SYSTEM CONTEXT: The user is currently working on a project with the following file tree. Read this code to understand the context, fix errors, or add new features. IMPORTANT: You do not need to output the entire file tree again. Only output the files that you are modifying or creating. The system will automatically merge your output with the existing files.]\n\nCurrent File Tree:\n\`\`\`json\n${JSON.stringify(condensedTree)}\n\`\`\`\n\n[USER REQUEST]: ${prompt}\n\nCRITICAL RULE: Output a completely new JSON object from scratch starting with { and ending with }. The root of your JSON MUST contain a "text" key with your message to the user, and a "fileTree" key with your generated code. DO NOT attempt to append to the existing file tree.`;
          }
          result = await generateResult(aiPrompt);
        } catch (apiError) {
          console.error("AI Generation Error:", apiError.message);
          import('fs').then(fs => fs.writeFileSync('ai_error.log', apiError.stack || apiError.message));
          
          const fallbackMessage = {
            message: JSON.stringify({ text: "Sorry, the AI is currently experiencing high demand. Spikes are usually temporary. Please try again later." }),
            sender: {
                _id: 'ai',
                email: 'Ai'
            }
          };
          
          io.to(socket.roomid).emit('project-message', fallbackMessage);
          return;
        }

        try {
          const aiMessage = {
              message: result,
              sender: {
                  _id: 'ai',
                  email: 'Ai'
              }
          };

          // Save AI's message to DB
          await projectModel.findByIdAndUpdate(socket.roomid, {
              $push: { messages: aiMessage }
          });

          // send AI response back to everyone in the room
          io.to(socket.roomid).emit('project-message', aiMessage);
        } catch (dbError) {
          console.error("DB Update Error for AI message:", dbError);
        }
      }
    } catch (error) {
      console.error("Error in project-message handler:", error);
    }
  });


  socket.on("file-tree-update", (data) => {
    socket.broadcast.to(socket.roomid).emit("file-tree-update", data);
  });

  socket.on('disconnect', () => {
    console.log('A user disconnected');
    if (socket.project) {
        if (roomUsers.has(socket.roomid)) {
            roomUsers.get(socket.roomid).delete(socket.id);
            const uniqueUsers = Array.from(new Map(Array.from(roomUsers.get(socket.roomid).values()).map(u => [u._id, u])).values());
            io.to(socket.roomid).emit("online-users", uniqueUsers);
            
            if (roomUsers.get(socket.roomid).size === 0) {
                roomUsers.delete(socket.roomid);
            }
        }
        socket.leave(socket.roomid);
    }
  });
});

server.listen(port, () => {
  console.log(`Server is running in port ${port}`);
});
