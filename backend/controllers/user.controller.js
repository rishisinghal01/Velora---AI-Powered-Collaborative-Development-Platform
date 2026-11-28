import crypto from "crypto";
import axios from "axios";
import userService from "../Services/user.service.js";
import { validationResult } from "express-validator";
import userModel from "../models/user.model.js";
import redisClient from "../Services/redis.service.js";
import { ethers } from "ethers";
import { extractTokenFromRequest } from "../middleware/auth.middleware.js";
import { getProblemByTitle, getDifficultyXp } from "../Services/problems.service.js";

const NONCE_TTL_SECONDS = 300;

const setAuthCookie = (res, token) => {
    res.cookie("token", token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 24 * 60 * 60 * 1000
    });
};

const buildMetaMaskLoginMessage = (nonce) => `Sign in to Velora IDE\nNonce: ${nonce}`;

const verifyGoogleToken = async ({ idToken, credential, accessToken }) => {
    const rawIdToken = idToken || credential;
    const expectedClientId = process.env.GOOGLE_CLIENT_ID;

    if (rawIdToken) {
        const { data } = await axios.get("https://oauth2.googleapis.com/tokeninfo", {
            params: { id_token: rawIdToken },
            timeout: 8000
        });
        const isVerified = data?.email_verified === true || data?.email_verified === "true";
        if (!data?.email || !isVerified) {
            throw new Error("Google account email is not verified");
        }
        if (expectedClientId && data.aud !== expectedClientId) {
            throw new Error("Google token audience mismatch");
        }
        return data.email.toLowerCase();
    }

    if (accessToken) {
        const tokenInfoRes = await axios.get("https://www.googleapis.com/oauth2/v3/tokeninfo", {
            params: { access_token: accessToken },
            timeout: 8000
        });
        const tokenInfo = tokenInfoRes.data || {};
        if (expectedClientId && tokenInfo.aud !== expectedClientId && tokenInfo.azp !== expectedClientId) {
            throw new Error("Google access token audience mismatch");
        }

        const userInfoRes = await axios.get("https://www.googleapis.com/oauth2/v3/userinfo", {
            headers: { Authorization: `Bearer ${accessToken}` },
            timeout: 8000
        });
        const userInfo = userInfoRes.data || {};
        if (!userInfo.email || userInfo.email_verified !== true) {
            throw new Error("Google account email is not verified");
        }
        return userInfo.email.toLowerCase();
    }

    return null;
};

export const metamaskNonceController = async (req, res) => {
    try {
        const address = req.query?.address || req.body?.address;
        if (!address || !ethers.isAddress(address)) {
            return res.status(400).json({ error: "A valid Ethereum address is required" });
        }

        const normalizedAddress = address.toLowerCase();
        const nonce = crypto.randomBytes(16).toString("hex");
        await redisClient.set(`metamask:nonce:${normalizedAddress}`, nonce, "EX", NONCE_TTL_SECONDS);

        return res.status(200).json({
            nonce,
            message: buildMetaMaskLoginMessage(nonce)
        });
    } catch (err) {
        console.error("MetaMask Nonce Error:", err);
        return res.status(500).json({ error: "Failed to generate login nonce" });
    }
};

export const metamaskLoginController = async (req, res) => {
    try {
        const { address, signature } = req.body;
        if (!address || !signature || !ethers.isAddress(address)) {
            return res.status(400).json({ error: "Valid address and signature are required" });
        }

        const normalizedAddress = address.toLowerCase();
        const nonceKey = `metamask:nonce:${normalizedAddress}`;
        const nonce = await redisClient.get(nonceKey);

        if (!nonce) {
            return res.status(401).json({ error: "Login nonce missing or expired. Please try again." });
        }

        // Consume nonce immediately so a signature cannot be replayed
        await redisClient.del(nonceKey);

        const message = buildMetaMaskLoginMessage(nonce);
        const recoveredAddress = ethers.verifyMessage(message, signature);

        if (recoveredAddress.toLowerCase() !== normalizedAddress) {
            return res.status(401).json({ error: "Invalid signature" });
        }

        const web3Email = `${normalizedAddress}@velora.web3`;
        let user = await userModel.findOne({ email: web3Email });

        if (!user) {
            const dummyPassword = crypto.randomBytes(24).toString("hex");
            user = await userService.createUser({
                email: web3Email,
                password: dummyPassword
            });
        }

        const token = user.generateJWT();
        const safeUser = user.toObject ? user.toObject() : { ...user };
        delete safeUser.password;

        setAuthCookie(res, token);
        return res.status(200).json({ user: safeUser, token });
    } catch (err) {
        console.error("MetaMask Login Error:", err);
        return res.status(500).json({ error: "Authentication failed" });
    }
};

export const googleLoginController = async (req, res) => {
    try {
        const { idToken, credential, accessToken } = req.body;
        if (!idToken && !credential && !accessToken) {
            return res.status(400).json({ error: "Google token is required" });
        }

        let verifiedEmail;
        try {
            verifiedEmail = await verifyGoogleToken({ idToken, credential, accessToken });
        } catch (verifyErr) {
            console.error("Google Token Verification Error:", verifyErr.message);
            return res.status(401).json({ error: "Invalid or unverified Google token" });
        }

        if (!verifiedEmail) {
            return res.status(401).json({ error: "Invalid Google token" });
        }

        let user = await userModel.findOne({ email: verifiedEmail });

        if (!user) {
            const dummyPassword = crypto.randomBytes(24).toString("hex");
            user = await userService.createUser({
                email: verifiedEmail,
                password: dummyPassword
            });
        }

        const token = user.generateJWT();
        const safeUser = user.toObject ? user.toObject() : { ...user };
        delete safeUser.password;

        setAuthCookie(res, token);
        return res.status(200).json({ user: safeUser, token });
    } catch (err) {
        console.error("Google Login Error:", err);
        return res.status(500).json({ error: "Google Authentication failed" });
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
        const safeUser = user.toObject ? user.toObject() : { ...user };
        delete safeUser.password;

        setAuthCookie(res, token);
        return res.status(201).send({ user: safeUser, token });
    } catch (error) {
        return res.status(400).send({ error: error.message });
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
        const safeUser = user.toObject ? user.toObject() : { ...user };
        delete safeUser.password;

        setAuthCookie(res, token);
        return res.status(200).json({ user: safeUser, token });
    } catch (err) {
        return res.status(400).send({ error: err.message });
    }
};

export const profileController = async (req, res) => {
    res.status(200).json({ user: req.user });
};

export const logoutcontroller = async (req, res) => {
    try {
        const token = extractTokenFromRequest(req);
        if (token) {
            await redisClient.set(token, "logout", "EX", 3600 * 24);
        }
        res.clearCookie("token");
        return res.status(200).json({ message: "Logged out successfully" });
    } catch (err) {
        return res.status(400).send(err.message);
    }
};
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
        const { problemTitle } = req.body;
        const problem = getProblemByTitle(problemTitle);
        if (!problem) {
            return res.status(400).json({ error: "Unknown problem title" });
        }

        const loggedInUser = await userModel.findOne({ email: req.user.email });
        if (!loggedInUser) return res.status(404).json({ error: "User not found" });

        // Check if already solved
        if (loggedInUser.solvedProblems.includes(problem.title)) {
            return res.status(200).json({ message: "Already solved, no XP awarded", xp: loggedInUser.xp });
        }

        // Require verified test case pass proof recorded by /projects/execute
        const totalCases = Array.isArray(problem.testCases) ? problem.testCases.length : 0;
        if (totalCases > 0) {
            const proofKey = `practice:passed:${loggedInUser._id}:${problem.title}`;
            const passedIndices = await redisClient.smembers(proofKey);
            const passedSet = new Set(passedIndices);
            const allPassed = problem.testCases.every((_, idx) => passedSet.has(String(idx)));
            if (!allPassed) {
                return res.status(403).json({ error: "All test cases must pass before awarding XP" });
            }
            await redisClient.del(proofKey);
        }

        // Derive XP strictly from the canonical problem difficulty
        const xpGained = getDifficultyXp(problem.difficulty);

        loggedInUser.xp = (loggedInUser.xp || 0) + xpGained;
        loggedInUser.solvedProblems.push(problem.title);

        await loggedInUser.save();

        const io = req.app.get('io');
        if (io) {
            io.emit('leaderboard-update');
        }

        return res.status(200).json({ message: "XP awarded!", xpAdded: xpGained, totalXp: loggedInUser.xp });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: "Failed to award XP" });
    }
};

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
