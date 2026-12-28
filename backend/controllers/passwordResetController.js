
const User = require("../models/User");
const PasswordReset = require("../models/PasswordReset");
const bcrypt = require("bcryptjs");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

const OTP_SECRET = process.env.RESET_OTP_SECRET;

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
    }
});

function hashOtp(otp) {
    return crypto
        .createHmac("sha256", OTP_SECRET)
        .update(otp)
        .digest("hex");
}

function hashToken(token) {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
}

// 1. Request an OTP
const requestPasswordReset = async (req, res) => {
    const genericMessage =
        "If an account exists for that email, an OTP will be sent.";

    try {
        const email = String(req.body.email || "")
            .trim()
            .toLowerCase();

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        const user = await User.findOne({ email });
//         console.log("Password reset requested for:", email);
// console.log("Registered user found:", Boolean(user));

        if (!user) {
            return res.status(200).json({
                message: genericMessage
            });
        }

        if (!OTP_SECRET) {
            console.error("RESET_OTP_SECRET is missing.");
            return res.status(500).json({
                message: "Password reset is not configured."
            });
        }

        // Invalidate any previous OTP for this user.
        await PasswordReset.deleteMany({ userId: user._id });

        const otp = crypto.randomInt(100000, 1000000).toString();

        await PasswordReset.create({
            userId: user._id,
            otpHash: hashOtp(otp),
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
            attempts: 0,
            verified: false
        });

        try {
            await transporter.sendMail({
                from: process.env.EMAIL_USER,
                to: user.email,
                subject: "Village Clinic Digitizer - Password Reset OTP",
                text:
                    `Your password reset OTP is ${otp}. ` +
                    "It expires in 5 minutes. If you did not request " +
                    "this, you can ignore this email."
            });
       } catch (emailError) {
    console.error("EMAIL SENDING FAILED:", emailError.message);
    console.error("Email error code:", emailError.code);

    await PasswordReset.deleteMany({ userId: user._id });
    throw emailError;
}

        return res.status(200).json({
            message: genericMessage
        });
    } catch (error) {
        console.error("Password reset request error:", error);

        return res.status(500).json({
            message: "Unable to process the request. Please try again."
        });
    }
};

// 2. Verify OTP
// 2. Verify OTP with atomic attempt handling
const verifyPasswordResetOtp = async (req, res) => {
    try {
        const email = String(req.body.email || "")
            .trim()
            .toLowerCase();

        const otp = String(req.body.otp || "").trim();

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                message: "Enter your email and the 6-digit OTP."
            });
        }

        if (!OTP_SECRET) {
            return res.status(500).json({
                message: "Password reset is not configured."
            });
        }

        const user = await User.findOne({ email }).select("_id");

        if (!user) {
            return res.status(400).json({
                message: "Invalid or expired OTP."
            });
        }

        // Atomically reserve one attempt.
        // Concurrent requests cannot reserve attempts beyond five.
        const reset = await PasswordReset.findOneAndUpdate(
            {
                userId: user._id,
                verified: false,
                attempts: { $lt: 5 },
                expiresAt: { $gt: new Date() }
            },
            {
                $inc: { attempts: 1 }
            },
            {
                new: true
            }
        );

        if (!reset) {
            return res.status(400).json({
                message: "Invalid or expired OTP."
            });
        }

        const suppliedHash = hashOtp(otp);

        const matches =
            typeof reset.otpHash === "string" &&
            /^[a-f0-9]{64}$/i.test(reset.otpHash) &&
            crypto.timingSafeEqual(
                Buffer.from(suppliedHash, "hex"),
                Buffer.from(reset.otpHash, "hex")
            );

        if (!matches) {
            // Remove the record after the fifth failed attempt.
            if (reset.attempts >= 5) {
                await PasswordReset.deleteOne({
                    _id: reset._id,
                    verified: false,
                    attempts: { $gte: 5 }
                });
            }

            return res.status(400).json({
                message: "Invalid or expired OTP."
            });
        }

        // Generate a cryptographically random, single-use reset token.
        const resetToken = crypto.randomBytes(32).toString("hex");
        const tokenExpiry = new Date(Date.now() + 10 * 60 * 1000);

        // Claim the record atomically so another concurrent request
        // cannot verify the same OTP and issue another reset token.
        const verifiedReset = await PasswordReset.findOneAndUpdate(
            {
                _id: reset._id,
                userId: user._id,
                verified: false,
                attempts: reset.attempts,
                expiresAt: { $gt: new Date() }
            },
            {
                $set: {
                    verified: true,
                    resetTokenHash: hashToken(resetToken),
                    resetTokenExpiresAt: tokenExpiry,
                    expiresAt: tokenExpiry
                }
            },
            {
                new: true
            }
        );

        if (!verifiedReset) {
            return res.status(400).json({
                message: "Invalid or expired OTP."
            });
        }

        return res.status(200).json({
            message: "OTP verified successfully.",
            resetToken
        });
    } catch (error) {
        console.error("OTP verification error:", error.message);

        return res.status(500).json({
            message: "Unable to verify OTP. Please try again."
        });
    }
};
// 3. Save the new password
const resetPassword = async (req, res) => {
    try {
        const resetToken = String(req.body.resetToken || "");
        const password = req.body.password;

        if (
            !resetToken ||
            typeof password !== "string" ||
            password.length < 8
        ) {
            return res.status(400).json({
                message: "A valid reset token and password of at least 8 characters are required."
            });
        }

        const reset = await PasswordReset.findOne({
            resetTokenHash: hashToken(resetToken),
            verified: true,
            resetTokenExpiresAt: { $gt: new Date() },
            expiresAt: { $gt: new Date() }
        });

        if (!reset) {
            return res.status(400).json({
                message: "Invalid or expired reset session. Request a new OTP."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const result = await User.updateOne(
            { _id: reset.userId },
            { $set: { password: hashedPassword } }
        );

        if (result.matchedCount !== 1) {
            await reset.deleteOne();

            return res.status(400).json({
                message: "Unable to reset password. Request a new OTP."
            });
        }

        // Consume the reset authorization so it cannot be reused.
        await PasswordReset.deleteMany({
            userId: reset.userId
        });

        return res.status(200).json({
            message: "Password changed successfully. Please log in."
        });
    } catch (error) {
        console.error("Password reset error:", error);

        return res.status(500).json({
            message: "Unable to reset password. Please try again."
        });
    }
};

module.exports = {
    requestPasswordReset,
    verifyPasswordResetOtp,
    resetPassword
};
