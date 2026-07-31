import mongoose from "mongoose";
import dotenv from "dotenv";
import Project from "./models/project.model.js";

dotenv.config({ path: ".env" });

const postcssContent = `export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
`;

mongoose.connect(process.env.MONGO_URI).then(async () => {
    try {
        const project = await Project.findOne().sort({ _id: -1 });
        if (project) {
            let tree = project.fileTree;
            
            // Fix postcss.config.js
            if (tree.frontend.directory['postcss.config.js']) {
                tree.frontend.directory['postcss.config.js'].file.contents = postcssContent;
            }

            project.markModified('fileTree');
            await project.save();
            console.log("Postcss fixed successfully!");
        } else {
            console.log("No projects found");
        }
    } catch (e) {
        console.error(e);
    }
    process.exit(0);
});
