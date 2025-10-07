import jwt from "jsonwebtoken";
import redisClient from "../Services/redis.service.js";

export const authUser =async (req, res, next) => {
  try {
    // get token from cookie or header
    const token =
      req.cookies?.token || req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const isBlacklisted=await redisClient.get(token);
    if(isBlacklisted){
        res.cookie("token","");
        res.status(400).send({error:"Unauthorized User"})
    }
    // verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // attach user to request
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: "Unauthorized" });
  }
};
