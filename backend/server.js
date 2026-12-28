const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

const patientRoutes = require("./routes/patientRoutes");
const visitRoutes = require("./routes/visitRoutes");
const authRoutes = require("./routes/authRoutes");
const authMiddleware = require("./middleware/authMiddleware");
const app = express();

const PORT = process.env.PORT || 5000;


// =========================
// MIDDLEWARE
// =========================

app.use(cors());

app.use(express.json());


// =========================
// ROUTES
// =========================

app.get("/api/health", (req, res) => {

    res.status(200).json({
        status: "ok",
        message: "Village Clinic Digitizer API is running"
    });

});


app.get("/", (req, res) => {

    res.send("Village Clinic Digitizer Backend");

});


// PATIENT ROUTES
app.use("/api/patients", authMiddleware, patientRoutes);
app.use("/api/visits", authMiddleware, visitRoutes);
app.use("/api/auth", authRoutes);
// =========================
// 404
// =========================

app.use((req, res) => {

    res.status(404).json({
        message: "Route not found"
    });

});


// =========================
// START SERVER
// =========================

const startServer = async () => {

    await connectDB();

    app.listen(PORT, () => {

        console.log(
            `Server running on http://localhost:${PORT}`
        );

    });

};


startServer();