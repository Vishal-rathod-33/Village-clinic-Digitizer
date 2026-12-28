
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const readline = require("readline");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

async function ask(question) {
    return new Promise((resolve) => {
        rl.question(question, resolve);
    });
}

async function resetAdminPassword() {
    try {
       if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from backend/.env");
}

await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to MongoDB.");

        const email = "clinicadmin@example.com";

        const user = await User.findOne({ email });

        if (!user) {
            console.log("Clinic Admin account was not found. No changes made.");
            return;
        }

        console.log(`Account found: ${user.email}`);
        console.log(`Role: ${user.role}`);

        if (user.role !== "admin") {
            console.log("This account is not an admin. No changes made.");
            return;
        }

        const password = await ask("Enter your new password (minimum 8 characters): ");
        const confirmation = await ask("Confirm your new password: ");

        if (password.length < 8) {
            console.log("Password must be at least 8 characters. No changes made.");
            return;
        }

        if (password !== confirmation) {
            console.log("Passwords do not match. No changes made.");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        user.password = hashedPassword;
        await user.save();

        console.log("Admin password reset successfully.");
        console.log("You can now log in with your new password.");
    } catch (error) {
        console.error("Password reset failed:", error.message);
        process.exitCode = 1;
    } finally {
        rl.close();
        await mongoose.disconnect().catch(() => {});
    }
}

resetAdminPassword();
