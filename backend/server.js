import './config.js';
import http from 'http';
import app from './app.js';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import projectModel from './models/project.model.js';
import userModel from './models/user.model.js';
import redisClient from './Services/redis.service.js';
import { generateResult } from './Services/ai.service.js';

const port = process.env.PORT || 3000;
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: process.env.FRONTEND_URL || true,
        credentials: true
    }
});

app.set('io', io);

export const authenticateSocket = async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.split(' ')[1];
    if (!token) return next(new Error("Authorization Error"));

    const isBlacklisted = await redisClient.get(token);
    if (isBlacklisted) return next(new Error("Authorization Error"));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded) return next(new Error("Authorization Error"));

    socket.user = decoded;

    const projectId = socket.handshake.query?.projectId;
    if (projectId && projectId !== 'undefined') {
        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return next(new Error("Invalid projectid"));
        }

        const project = await projectModel.findById(projectId);
        if (!project) {
            return next(new Error("Project not found"));
        }

        let userId = decoded.id || decoded._id;
        if (!userId && decoded.email) {
            const userDoc = await userModel.findOne({ email: decoded.email });
            userId = userDoc?._id;
        }

        const isMember = userId && project.users.some(
            (memberId) => memberId.toString() === userId.toString()
        );
        if (!isMember) {
            return next(new Error("Unauthorized: Not a project member"));
        }

        socket.project = project;
    }

    return next();
  } catch (err) {
    return next(err);
  }
};

io.use(authenticateSocket);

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

      const uniqueUsers = Array.from(
          new Map(Array.from(roomUsers.get(socket.roomid).values()).map(u => [u._id, u])).values()
      );

      setTimeout(() => {
          io.to(socket.roomid).emit("online-users", uniqueUsers);
      }, 100);
  }

  socket.on("project-message", async (data) => {
    try {
      if (!socket.roomid || !socket.project) return;
      const message = data?.message;
      if (!message) return;

      await projectModel.findByIdAndUpdate(socket.roomid, {
          $push: { messages: data }
      });

      socket.broadcast.to(socket.roomid).emit("project-message", data);

      const aiIsPresentINMessage = typeof message === 'string' && message.includes("@ai");

      if (aiIsPresentINMessage) {
        const prompt = message.replace("@ai", "").trim();

        let result;
        try {
          const project = await projectModel.findById(socket.roomid);
          const currentFileTree = project?.fileTree || {};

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

          await projectModel.findByIdAndUpdate(socket.roomid, {
              $push: { messages: aiMessage }
          });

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
    if (!socket.roomid || !socket.project) return;
    socket.broadcast.to(socket.roomid).emit("file-tree-update", data);
  });

  socket.on('disconnect', () => {
    console.log('A user disconnected');
    if (socket.project) {
        if (roomUsers.has(socket.roomid)) {
            roomUsers.get(socket.roomid).delete(socket.id);
            const uniqueUsers = Array.from(
                new Map(Array.from(roomUsers.get(socket.roomid).values()).map(u => [u._id, u])).values()
            );
            io.to(socket.roomid).emit("online-users", uniqueUsers);

            if (roomUsers.get(socket.roomid).size === 0) {
                roomUsers.delete(socket.roomid);
            }
        }
        socket.leave(socket.roomid);
    }
  });
});

if (process.env.NODE_ENV !== 'test') {
    server.listen(port, () => {
        console.log(`Server is running in port ${port}`);
    });
}

export { server, io };
