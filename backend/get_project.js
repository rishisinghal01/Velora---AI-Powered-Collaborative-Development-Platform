import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config({ path: './.env' });

async function run() {
  await mongoose.connect(process.env.MONGO_URI);
  
  const Project = mongoose.model('/project', new mongoose.Schema({}, { strict: false }));
  const projects = await Project.find().sort({ _id: -1 }).limit(1);
  if (projects.length > 0) {
    const fileTree = projects[0].get('fileTree');
    const bPkg = fileTree.backend?.directory?.['package.json']?.file?.contents;
    console.log("Backend package.json:\n", bPkg);
  }
  process.exit();
}
run();
