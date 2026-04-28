import projectModel from '../models/project.model.js'
import mongoose from 'mongoose';
export const createProject = async ({ name, userId }) => {
    if (!name) throw new Error("Name is required");
    if (!userId) throw new Error("UserId is required");

    let project;
    try {

        project = await projectModel.create({  // <-- add await
            name,
            users: [userId]
        });

    }
    catch (err) {
        if (err.code === 11000) {
            throw new Error("Project name is already existx");
        }
        throw err
    }
    return project;
}




export const getAllProjectByUserId = async ({ userId }) => {
    if (!userId) {
        throw new Error("UserId is required");
    }

    const alluserPorjects = await projectModel.find({
        users: userId
    })
    return alluserPorjects;

}


export const addUserToProject = async ({ projectId, users, userId }) => {
    if (!projectId) {
        throw new Error("projectId is required")
    }

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new Error("Invalid projectId")
    }

    if (!users) {
        throw new Error("users are required")
    }

    if (!Array.isArray(users) || users.some(userId => !mongoose.Types.ObjectId.isValid(userId))) {
        throw new Error("Invalid userId(s) in users array")
    }

    if (!userId) {
        throw new Error("userId is required")
    }

    if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw new Error("Invalid userId")
    }
    const project = projectModel.findOne({
        _id: projectId,
        users: userId
    })

    if (!project) {
        throw new Error("User is not belong to this project")
    }
    const updatedProject = await projectModel.findOneAndUpdate({
        _id: projectId
    }, {
        $addToSet: {
            users: {
                $each: users
            }
        }
    }, {
        new: true
    })

    return updatedProject;
}
export const getProjectById = async ({ projectId }) => {
    if (!projectId) throw new Error("projectId is required");
    if (!mongoose.Types.ObjectId.isValid(projectId)) throw new Error("Invalid projectId");

    const project = await projectModel.findOne({ _id: projectId }).populate("users"); // ✅ correct field name
    return project;
}

export const updateFileTree = async ({ projectId, fileTree }) => {
    if (!projectId) {
        throw new Error("projectId is required")
    }

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
        throw new Error("Invalid projectId")
    }

    if (!fileTree) {
        throw new Error("fileTree is required")
    }

    const project = await projectModel.findOneAndUpdate({
        _id: projectId
    }, {
        fileTree
    }, {
        new: true
    })

    return project;
}

export const removeUserFromProject = async ({ projectId, userIdToRemove, userId }) => {
    if (!projectId) throw new Error("projectId is required");
    if (!mongoose.Types.ObjectId.isValid(projectId)) throw new Error("Invalid projectId");
    if (!userIdToRemove) throw new Error("userIdToRemove is required");
    if (!mongoose.Types.ObjectId.isValid(userIdToRemove)) throw new Error("Invalid userIdToRemove");
    if (!userId) throw new Error("userId is required");
    if (!mongoose.Types.ObjectId.isValid(userId)) throw new Error("Invalid userId");

    const project = await projectModel.findOne({
        _id: projectId,
        users: userId
    });

    if (!project) {
        throw new Error("User does not belong to this project");
    }

    const updatedProject = await projectModel.findOneAndUpdate({
        _id: projectId
    }, {
        $pull: {
            users: userIdToRemove
        }
    }, {
        new: true
    }).populate("users");

    return updatedProject;
}

export const deleteProject = async ({ projectId, userId }) => {
    if (!projectId) throw new Error("projectId is required");
    if (!mongoose.Types.ObjectId.isValid(projectId)) throw new Error("Invalid projectId");
    if (!userId) throw new Error("userId is required");

    const project = await projectModel.findOne({
        _id: projectId,
        users: userId
    });

    if (!project) {
        throw new Error("User does not belong to this project");
    }

    await projectModel.findByIdAndDelete(projectId);
    return project;
}


export default { createProject, getAllProjectByUserId, addUserToProject, getProjectById, updateFileTree, removeUserFromProject, deleteProject };