import projectModel from "../models/project.model.js";
import mongoose from "mongoose";

const createHttpError = (message, statusCode) => {
    const err = new Error(message);
    err.statusCode = statusCode;
    return err;
};

const assertValidObjectId = (id, fieldName) => {
    if (!id) throw createHttpError(`${fieldName} is required`, 400);
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw createHttpError(`Invalid ${fieldName}`, 400);
    }
};

const assertProjectMember = async (projectId, userId, { populateUsers = false } = {}) => {
    assertValidObjectId(projectId, "projectId");
    assertValidObjectId(userId, "userId");

    const query = projectModel.findById(projectId);
    if (populateUsers) query.populate("users");
    const project = await query;

    if (!project) {
        throw createHttpError("Project not found", 404);
    }

    const isMember = project.users.some((member) => {
        const memberId = member?._id ? member._id.toString() : member.toString();
        return memberId === userId.toString();
    });

    if (!isMember) {
        throw createHttpError("User does not belong to this project", 403);
    }

    return project;
};

export const createProject = async ({ name, userId }) => {
    if (!name) throw createHttpError("Name is required", 400);
    if (!userId) throw createHttpError("UserId is required", 400);

    try {
        return await projectModel.create({
            name,
            users: [userId]
        });
    } catch (err) {
        if (err.code === 11000) {
            throw createHttpError("Project name already exists", 400);
        }
        throw err;
    }
};

export const getAllProjectByUserId = async ({ userId }) => {
    if (!userId) {
        throw createHttpError("UserId is required", 400);
    }

    return await projectModel.find({
        users: userId
    });
};

export const addUserToProject = async ({ projectId, users, userId }) => {
    if (!users) {
        throw createHttpError("users are required", 400);
    }
    if (!Array.isArray(users) || users.some((id) => !mongoose.Types.ObjectId.isValid(id))) {
        throw createHttpError("Invalid userId(s) in users array", 400);
    }

    await assertProjectMember(projectId, userId);

    return await projectModel.findOneAndUpdate(
        { _id: projectId },
        { $addToSet: { users: { $each: users } } },
        { new: true }
    );
};

export const getProjectById = async ({ projectId, userId }) => {
    return await assertProjectMember(projectId, userId, { populateUsers: true });
};

export const updateFileTree = async ({ projectId, fileTree, userId }) => {
    if (!fileTree || typeof fileTree !== "object") {
        throw createHttpError("fileTree is required", 400);
    }

    await assertProjectMember(projectId, userId);

    return await projectModel.findOneAndUpdate(
        { _id: projectId },
        { fileTree },
        { new: true }
    );
};

export const removeUserFromProject = async ({ projectId, userIdToRemove, userId }) => {
    assertValidObjectId(userIdToRemove, "userIdToRemove");
    await assertProjectMember(projectId, userId);

    return await projectModel.findOneAndUpdate(
        { _id: projectId },
        { $pull: { users: userIdToRemove } },
        { new: true }
    ).populate("users");
};

export const deleteProject = async ({ projectId, userId }) => {
    const project = await assertProjectMember(projectId, userId);
    await projectModel.findByIdAndDelete(projectId);
    return project;
};

export default {
    createProject,
    getAllProjectByUserId,
    addUserToProject,
    getProjectById,
    updateFileTree,
    removeUserFromProject,
    deleteProject
};
