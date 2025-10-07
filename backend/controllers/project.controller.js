import projectModel from '../models/project.model.js'
import projectServide from '../Services/project.service.js'
import { validationResult } from 'express-validator'
import userModel from '../models/user.model.js'
import { response } from 'express'
export const createProject = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).send({ errors: errors.array() })

    }

    try {

        const { name } = req.body;
        const loggedInUser = await userModel.findOne({ email: req.user.email });
        const userId = loggedInUser._id;
        const newproject = await projectServide.createProject({ name, userId })
        res.status(200).json(newproject);
    }


    catch (err) {
        res.status(400).send(err.message);
    }


}

export const getAllProject = async (req, res) => {
    try {
        const loggedInUser = await userModel.findOne({ email: req.user.email });
        const userrId = loggedInUser._id;
        const alluserPorjects = await projectServide.getAllProjectByUserId({
            userId: userrId,
        })
        return res.status(200).json({
            projects: alluserPorjects
        })
    }
    catch (err) {
        console.log(err.message);
        res.status(400).json({ error: err.message })
    }
}

export const addUserToProject = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() })
    }
    try{
         const {projectId,users}=req.body;

         const loggedInUser=await userModel.findOne({email:req.user.email});

         const project=await projectServide.addUserToProject({
            projectId,users,userId:loggedInUser._id
         })
            return res.status(200).json({
            project,
        })

    }
    catch(err){
        console.log(err.message);
        res.status(400).json({errors:err.message});
    }
}
export const getProjectByyId = async (req, res) => {
    const { projectId } = req.params;
    try {
        const project = await projectServide.getProjectById({ projectId });
        return res.status(200).json({ project });
    } catch (err) {
        console.log(err);
        res.status(400).json({ error: err.message });
    }
}


export const updateFileTree = async (req, res) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {

        const { projectId, fileTree } = req.body;

        const project = await projectService.updateFileTree({
            projectId,
            fileTree
        })

        return res.status(200).json({
            project
        })

    } catch (err) {
        console.log(err)
        res.status(400).json({ error: err.message })
    }

}