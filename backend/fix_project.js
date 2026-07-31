import mongoose from "mongoose";
import dotenv from "dotenv";
import Project from "./models/project.model.js";

dotenv.config({ path: ".env" });

const homePageContent = `import React from 'react';
import DoctorCard from '../components/DoctorCard';
import { doctors } from '../data/doctors';

const HomePage = () => {
  return (
    <div className="space-y-12">
      <div className="text-center">
        <h1 className="text-5xl md:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-primary-blue to-secondary-teal mb-6">
          Find Your Perfect Doctor
        </h1>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto">
          Book appointments with top-rated medical professionals in your area.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {doctors.map(doctor => (
          <DoctorCard key={doctor.id} doctor={doctor} />
        ))}
      </div>
    </div>
  );
};

export default HomePage;
`;

mongoose.connect(process.env.MONGO_URI).then(async () => {
    try {
        const project = await Project.findOne().sort({ _id: -1 });
        if (project) {
            let tree = project.fileTree;
            
            // Add HomePage.jsx
            if (!tree.frontend.directory.src.directory.pages.directory['HomePage.jsx']) {
                tree.frontend.directory.src.directory.pages.directory['HomePage.jsx'] = {
                    file: {
                        contents: homePageContent
                    }
                };
            }
            
            // Fix package.json
            const pkgStr = tree.frontend.directory['package.json'].file.contents;
            const pkg = JSON.parse(pkgStr);
            if (!pkg.dependencies['@heroicons/react']) {
                pkg.dependencies['@heroicons/react'] = '^2.0.18';
                tree.frontend.directory['package.json'].file.contents = JSON.stringify(pkg, null, 2);
            }

            project.markModified('fileTree');
            await project.save();
            console.log("Project fixed successfully!");
        } else {
            console.log("No projects found");
        }
    } catch (e) {
        console.error(e);
    }
    process.exit(0);
});
