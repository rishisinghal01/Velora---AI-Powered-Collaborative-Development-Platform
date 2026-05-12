import { Router } from "express";
import * as userController from "../controllers/user.controller.js";
import { body } from "express-validator";
import * as authMiddleware from "../middleware/auth.middleware.js"
const router=Router();
router.post('/register',
    body('email').isEmail().withMessage('Invalid email format'),
    body('password').isLength({min:3}).withMessage('Password must be at least 6 characters long'),
    userController.createUserController);
router.post("/login",
    body('email').isEmail().withMessage('Invalid email format'),
    body('password').notEmpty().withMessage('Password is required'),
    userController.loginUserController)

router.post("/metamask-login", userController.metamaskLoginController);
router.post("/google-login", userController.googleLoginController);

router.get("/profile",authMiddleware.authUser,userController.profileController);
router.get("/logout",authMiddleware.authUser,userController.logoutcontroller)
router.get("/all",authMiddleware.authUser,userController.getAllUserController);

router.post("/award-xp", authMiddleware.authUser, userController.awardXp);
router.get("/leaderboard", userController.getLeaderboard); // Public endpoint so anyone can view it

export default router;