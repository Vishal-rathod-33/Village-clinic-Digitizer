const mongoose = require("mongoose");

const Visit = require("../models/Visit");
const Patient = require("../models/Patient");


/* =========================
   CREATE VISIT
========================= */

const createVisit = async (req, res) => {

    try {

        const {
            patientId,
            visitDate,
            symptoms,
            bloodPressure,
            temperature,
            weight,
            diagnosis,
            doctorNotes,
            prescription,
            followUpDate
        } = req.body;


        if (!patientId) {

            return res.status(400).json({
                message: "Patient ID is required."
            });

        }


        if (!mongoose.Types.ObjectId.isValid(patientId)) {

            return res.status(400).json({
                message: "Invalid patient ID."
            });

        }


        const patient =
            await Patient.findById(patientId);


        if (!patient) {

            return res.status(404).json({
                message: "Patient not found."
            });

        }


        const visit =
            await Visit.create({

                patientId,
                visitDate,
                symptoms,
                bloodPressure,
                temperature,
                weight,
                diagnosis,
                doctorNotes,
                prescription,
                followUpDate

            });


        res.status(201).json({

            message:
                "Visit recorded successfully.",

            visit

        });


    } catch (error) {

        console.error(
            "Create visit error:",
            error
        );


        if (error.name === "ValidationError") {

            return res.status(400).json({

                message:
                    "Invalid visit data.",

                errors:
                    Object.values(error.errors)
                        .map(
                            validationError =>
                                validationError.message
                        )

            });

        }


        res.status(500).json({

            message:
                "Unable to record visit."

        });

    }
};


/* =========================
   GET ALL VISITS
========================= */

const getAllVisits = async (req, res) => {
    try {
        const visits = await Visit.find()
            .populate("patientId", "patientId name")
            .sort({ visitDate: -1 });

        res.status(200).json(visits);

    } catch (error) {
        console.error("Get all visits error:", error);

        res.status(500).json({
            message: "Unable to load all visits."
        });
    }
};

/* =========================
   GET PATIENT VISITS
========================= */

const getPatientVisits = async (req, res) => {

    try {

        const { patientId } = req.params;


        if (!mongoose.Types.ObjectId.isValid(patientId)) {

            return res.status(400).json({

                message:
                    "Invalid patient ID."

            });

        }


        const patient =
            await Patient.findById(patientId);


        if (!patient) {

            return res.status(404).json({

                message:
                    "Patient not found."

            });

        }


        const visits =
            await Visit.find({

                patientId: patientId

            }).sort({

                visitDate: -1

            });


        res.status(200).json(visits);


    } catch (error) {

        console.error(
            "Get patient visits error:",
            error
        );


        res.status(500).json({

            message:
                "Unable to load visits."

        });

    }
};


/* =========================
   GET SINGLE VISIT
========================= */

const getVisitById = async (req, res) => {

    try {

        const { id } = req.params;


        if (!mongoose.Types.ObjectId.isValid(id)) {

            return res.status(400).json({

                message:
                    "Invalid visit ID."

            });

        }


        const visit =
            await Visit.findById(id)
                .populate(
                    "patientId",
                    "patientId name"
                );


        if (!visit) {

            return res.status(404).json({

                message:
                    "Visit not found."

            });

        }


        res.status(200).json(visit);


    } catch (error) {

        console.error(
            "Get visit error:",
            error
        );


        res.status(500).json({

            message:
                "Unable to load visit."

        });

    }
};


/* =========================
   GET TODAY'S VISITS
========================= */

const getTodaysVisits = async (req, res) => {

    try {

        const now = new Date();


        /* =========================
           START OF TODAY
        ========================= */

        const startOfDay =
            new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate(),
                0,
                0,
                0,
                0
            );


        /* =========================
           START OF TOMORROW
        ========================= */

        const startOfTomorrow =
            new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate() + 1,
                0,
                0,
                0,
                0
            );


        /* =========================
           COUNT TODAY'S VISITS
        ========================= */

        const count =
            await Visit.countDocuments({

                visitDate: {
                    $gte: startOfDay,
                    $lt: startOfTomorrow
                }

            });


        res.status(200).json({

            count

        });


    } catch (error) {

        console.error(
            "Get today's visits error:",
            error
        );


        res.status(500).json({

            message:
                "Unable to load today's visits."

        });

    }
};


/* =========================
   UPDATE VISIT
========================= */

const updateVisit = async (req, res) => {

    try {

        const { id } = req.params;


        if (!mongoose.Types.ObjectId.isValid(id)) {

            return res.status(400).json({

                message:
                    "Invalid visit ID."

            });

        }


        const {
            visitDate,
            symptoms,
            bloodPressure,
            temperature,
            weight,
            diagnosis,
            doctorNotes,
            prescription,
            followUpDate
        } = req.body;


        const visit =
            await Visit.findById(id);


        if (!visit) {

            return res.status(404).json({

                message:
                    "Visit not found."

            });

        }


        visit.visitDate =
            visitDate;

        visit.symptoms =
            symptoms;

        visit.bloodPressure =
            bloodPressure;

        visit.temperature =
            temperature;

        visit.weight =
            weight;

        visit.diagnosis =
            diagnosis;

        visit.doctorNotes =
            doctorNotes;

        visit.prescription =
            prescription;

        visit.followUpDate =
            followUpDate;


        await visit.save();


        res.status(200).json({

            message:
                "Visit updated successfully.",

            visit

        });


    } catch (error) {

        console.error(
            "Update visit error:",
            error
        );


        if (error.name === "ValidationError") {

            return res.status(400).json({

                message:
                    "Invalid visit data.",

                errors:
                    Object.values(error.errors)
                        .map(
                            validationError =>
                                validationError.message
                        )

            });

        }


        res.status(500).json({

            message:
                "Unable to update visit."

        });

    }
};


/* =========================
   DELETE VISIT
========================= */

const deleteVisit = async (req, res) => {

    try {

        const { id } = req.params;


        if (!mongoose.Types.ObjectId.isValid(id)) {

            return res.status(400).json({

                message:
                    "Invalid visit ID."

            });

        }


        const visit =
            await Visit.findById(id);


        if (!visit) {

            return res.status(404).json({

                message:
                    "Visit not found."

            });

        }


        await Visit.findByIdAndDelete(id);


        res.status(200).json({

            message:
                "Visit deleted successfully."

        });


    } catch (error) {

        console.error(
            "Delete visit error:",
            error
        );


        res.status(500).json({

            message:
                "Unable to delete visit."

        });

    }
};


/* =========================
   EXPORT CONTROLLERS
========================= */

module.exports = {
    createVisit,
    getAllVisits,
    getPatientVisits,
    getVisitById,
    getTodaysVisits,
    updateVisit,
    deleteVisit
};