const express = require("express");

const {
    createVisit,
    getAllVisits,
    getPatientVisits,
    getVisitById,
    getTodaysVisits,
    updateVisit,
    deleteVisit
} = require("../controllers/visitController");


const router = express.Router();
/* =========================
   GET ALL VISITS
========================= */

router.get(
    "/",
    getAllVisits
);

/* =========================
   CREATE VISIT
========================= */

router.post(
    "/",
    createVisit
);


/* =========================
   GET TODAY'S VISITS
========================= */

router.get(
    "/today",
    getTodaysVisits
);


/* =========================
   GET PATIENT VISITS
========================= */

router.get(
    "/patient/:patientId",
    getPatientVisits
);


/* =========================
   GET SINGLE VISIT
========================= */

router.get(
    "/:id",
    getVisitById
);


/* =========================
   UPDATE VISIT
========================= */

router.put(
    "/:id",
    updateVisit
);


/* =========================
   DELETE VISIT
========================= */

router.delete(
    "/:id",
    deleteVisit
);


module.exports = router;