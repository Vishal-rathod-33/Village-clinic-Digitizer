const express = require("express");

const {
    createPatient,
    getPatients,
    getTodaysPatients,
    getPatientById,
    updatePatient,
    deletePatient
} = require("../controllers/patientController");

const router = express.Router();


// POST /api/patients
router.post("/", createPatient);


// GET /api/patients
router.get("/", getPatients);
// GET /api/patients/today
router.get("/today", getTodaysPatients);

// GET /api/patients/:id
router.get("/:id", getPatientById);


// PUT /api/patients/:id
router.put("/:id", updatePatient);


// DELETE /api/patients/:id
router.delete("/:id", deletePatient);


module.exports = router;