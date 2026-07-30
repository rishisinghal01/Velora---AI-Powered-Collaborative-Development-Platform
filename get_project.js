import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config({ path: './backend/.env' });

const projectSchema = new mongoose.Schema({
  name: String,
  fileTree: Object,
  users: Array,
  messages: Array,
});
const Project = mongoose.model('Project', projectSchema, 'projects');

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const projects = await Project.find().sort({ _id: -1 }).limit(1);
  if (projects.length > 0) {
    const fileTree = projects[0].fileTree;
    let mainApp = "Not found";
    try {
        mainApp = fileTree.frontend.directory.childFilesOrFolders.src.directory.childFilesOrFolders['App.jsx'].file.contents;
    } catch(e) {}
    console.log("Project Name:", projects[0].name);
    console.log("App.jsx length:", mainApp.length);
  } else {
    console.log("No projects found.");
  }
  process.exit();
}
run();
