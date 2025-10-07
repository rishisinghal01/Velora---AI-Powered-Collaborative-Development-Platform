import userService from "../Services/user.service.js";
import { validationResult } from "express-validator";
import userModel from "../models/user.model.js";
import redisClient from "../Services/redis.service.js";
export const createUserController = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    try {
        const user = await userService.createUser(req.body);


        const token = user.generateJWT();

        delete user._doc.password;
        res.status(201).send({ user, token });

    } catch (error) {
        res.status(400).send({ error: error.message });
    }
};

export const loginUserController = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }


    try {
        const { email, password } = req.body;
        const user = await userModel.findOne({ email }).select("+password");
        if (!user) {
            return res.status(401).json({ error: "Invalid email or password" });
        }

        const isMatch = await user.isValidPassword(password);
        if (!isMatch) {
            return res.status(401).json({ error: "Invalid email or password" });

        }
        const token = user.generateJWT();
        delete user._doc.password;

        res.status(200).json({ user, token });
    }
    catch (err) {
        res.status(400).send({ error: err.message });
    }
}
export const profileController = async (req, res) => {
    res.status(200).json({ user: req.user });
}

export const logoutcontroller = async (req, res) => {
    try {
        const token = req.cookies.token || req.headers.authorization?.split(" ")[1];


        redisClient.set(token, "logout", "EX", 3600 * 24);


        res.status(200).json({ message: "Logged out successfully" });

    }
    catch (err) {
        res.status(400).send(err.message)
    }
}
export const getAllUserController=async (req,res)=>{
try{

    const loggedInUser=await userModel.findOne({email:req.user.email})
    const userid=loggedInUser._id;
const allusers=await userService.getAllUsers({userid})
res.status(200).json({allusers:allusers})
}
catch(err){
    console.log(err);
    res.status(400).json({error:err.message})
}
}
