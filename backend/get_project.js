import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config({ path: './.env' });

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  
  const Project = mongoose.model('/project', new mongoose.Schema({}, { strict: false }));
  const projects = await Project.find().sort({ _id: -1 }).limit(1);
  if (projects.length > 0) {
    const latestProject = projects[0];
    const fileTree = latestProject.get('fileTree');
    if (fileTree.backend && fileTree.backend.directory && fileTree.backend.directory['package.json']) {
       let bPkg = fileTree.backend.directory['package.json'].file.contents;
       // Replace bcrypt with bcryptjs
       bPkg = bPkg.replace(/"bcrypt":\s*"[^"]+"/, '"bcryptjs": "^2.4.3"');
       fileTree.backend.directory['package.json'].file.contents = bPkg;
       
       // Also fix imports in controllers
       const controllers = fileTree.backend.directory.controllers?.directory;
       if (controllers) {
           for (const file in controllers) {
               if (controllers[file].file) {
                   controllers[file].file.contents = controllers[file].file.contents.replace(/require\(['"]bcrypt['"]\)/g, "require('bcryptjs')");
               }
           }
       }
       
       await Project.updateOne({ _id: latestProject._id }, { $set: { fileTree: fileTree } });
       console.log("Fixed bcrypt to bcryptjs in the database!");
    }
  }
  process.exit();
}
run();
