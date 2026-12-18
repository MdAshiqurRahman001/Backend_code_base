import express from "express";
import { authController } from "./auth.controller";
import auth from "../../middlewares/auth";
import { UserRole } from "@prisma/client";


import validateRequest from "../../middlewares/validateRequest";
import { authValidation } from "./auth.validation";

const router = express.Router();

router.post("/login", validateRequest(authValidation.createSchema), authController.loginUser);

router.post("/logout", authController.logoutUser);

router.get("/profile", auth(), authController.getMyProfile);

router.put("/change-password", auth(), validateRequest(authValidation.changePasswordValidationSchema), authController.changePassword);

router.post('/forgot-password', authController.forgotPassword);

router.post('/resend-otp', authController.resendOtp);

router.post('/verify-otp', authController.verifyOtp);

router.post('/reset-password', authController.resetPassword);

/* ===========================================================================================
 ************************************* SOCIAL LOGIN ******************************************
 * =========================================================================================== */

//Google login

// OAuth redirect routes (for web)
router.get("/google", authController.getGoogleAuthUrl);

// OAuth callback route
router.get("/google/callback", authController.googleCallback);

// Token-based login routes (for mobile apps)
router.post("/google-login", authController.googleLogin);

//Facebook login

// OAuth redirect routes (for web)
router.get("/facebook", authController.getFacebookAuthUrl);

// OAuth callback route
router.get("/facebook/callback", authController.facebookCallback);

// Token-based login routes (for mobile apps)
router.post("/facebook-login", authController.facebookLogin);

export const authRoutes = router;