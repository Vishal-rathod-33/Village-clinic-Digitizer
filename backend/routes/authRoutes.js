
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const authMiddleware = require("../middleware/authMiddleware");

const {
    registerUser,
    loginUser
} = require("../controllers/authController");

const {
    requestPasswordReset,
    verifyPasswordResetOtp,
    resetPassword
} = require("../controllers/passwordResetController");

const router = express.Router();

// Common rate-limit configuration
const createRateLimiter = (limit, message) =>
    rateLimit({
        windowMs: 15 * 60 * 1000, // 15 minutes
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        message: { message },
    });

// Maximum 5 password-reset requests per IP in 15 minutes
const forgotPasswordLimiter = createRateLimiter(
    5,
    "Too many password-reset requests. Please try again after 15 minutes."
);

// Maximum 10 OTP verification attempts per IP in 15 minutes
const verifyOtpLimiter = createRateLimiter(
    10,
    "Too many OTP verification attempts. Please try again after 15 minutes."
);

// Maximum 10 password-reset submissions per IP in 15 minutes
const resetPasswordLimiter = createRateLimiter(
    10,
    "Too many password-reset attempts. Please try again after 15 minutes."
);

// Authentication routes
router.post("/register", registerUser);
router.post("/login", loginUser);

// Password recovery routes with rate limiting
router.post(
    "/forgot-password",
    forgotPasswordLimiter,
    requestPasswordReset
);

router.post(
    "/verify-reset-otp",
    verifyOtpLimiter,
    verifyPasswordResetOtp
);

router.post(
    "/reset-password",
    resetPasswordLimiter,
    resetPassword
);

// Authenticated user information
router.get("/me", authMiddleware, (req, res) => {
    res.status(200).json({
        message: "Authentication successful.",
        user: req.user
    });
});

module.exports = router;
