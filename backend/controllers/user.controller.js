import userService from "../Services/user.service.js";
import { validationResult } from "express-validator";
import userModel from "../models/user.model.js";
import redisClient from "../Services/redis.service.js";
import { ethers } from "ethers";

export const metamaskLoginController = async (req, res) => {
    try {
        const { address, signature } = req.body;
        if (!address || !signature) {
            return res.status(400).json({ error: "Address and signature are required" });
        }

        // Verify the signature
        const message = "Sign in to Velora IDE";
        const recoveredAddress = ethers.verifyMessage(message, signature);

        if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
            return res.status(401).json({ error: "Invalid signature" });
        }

        const web3Email = `${address.toLowerCase()}@velora.web3`;
        let user = await userModel.findOne({ email: web3Email });

        if (!user) {
            // Create user with a dummy secure password
            const dummyPassword = ethers.id(address + Date.now()).substring(0, 16);
            user = await userService.createUser({
                email: web3Email,
                password: dummyPassword
            });
        }

        const token = user.generateJWT();
        delete user._doc.password;

        res.status(200).json({ user, token });
    } catch (err) {
        console.error("MetaMask Login Error:", err);
        res.status(500).json({ error: "Authentication failed" });
    }
};

export const googleLoginController = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ error: "Email is required" });
        }

        let user = await userModel.findOne({ email });

        if (!user) {
            // Create user with a dummy secure password
            const dummyPassword = Math.random().toString(36).slice(-8) + Date.now();
            user = await userService.createUser({
                email: email,
                password: dummyPassword
            });
        }

        const token = user.generateJWT();
        delete user._doc.password;

        res.status(200).json({ user, token });
    } catch (err) {
        console.error("Google Login Error:", err);
        res.status(500).json({ error: "Google Authentication failed" });
    }
};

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
} catch(err) {
    console.log(err);
    res.status(400).json({error:err.message})
}
}

export const awardXp = async (req, res) => {
    try {
        const { problemTitle, difficulty } = req.body;
        const loggedInUser = await userModel.findOne({ email: req.user.email });
        if (!loggedInUser) return res.status(404).json({ error: "User not found" });

        // Check if already solved
        if (loggedInUser.solvedProblems.includes(problemTitle)) {
            return res.status(200).json({ message: "Already solved, no XP awarded", xp: loggedInUser.xp });
        }

        // Determine XP
        let xpGained = 10;
        if (difficulty === 'Medium') xpGained = 30;
        if (difficulty === 'Hard') xpGained = 50;

        loggedInUser.xp = (loggedInUser.xp || 0) + xpGained;
        loggedInUser.solvedProblems.push(problemTitle);
        
        await loggedInUser.save();

        // Emit real-time event
        req.app.get('io').emit('leaderboard-update');

        res.status(200).json({ message: "XP awarded!", xpAdded: xpGained, totalXp: loggedInUser.xp });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to award XP" });
    }
}

export const getLeaderboard = async (req, res) => {
    try {
        const topUsers = await userModel.find({ email: { $regex: /@velora\.web3$/ } })
            .sort({ xp: -1 })
            .limit(10)
            .select("email xp solvedProblems");
        res.status(200).json({ leaderboard: topUsers });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch leaderboard" });
    }
}
