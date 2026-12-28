const mongoose = require("mongoose");

const Patient = require("../models/Patient");
const Visit = require("../models/Visit");


/* =========================
   CREATE PATIENT
========================= */

const createPatient = async (req, res) => {

    try {

        const {
            name,
            age,
            gender,
            phone,
            address,
            bloodGroup,
            emergencyContact
        } = req.body;


        /* =========================
           BASIC VALIDATION
        ========================= */

        if (!name || age === undefined || !gender) {

            return res.status(400).json({
                message: "Name, age and gender are required."
            });

        }


        /* =========================
           GENERATE PATIENT ID
        ========================= */

        const lastPatient =
            await Patient
                .findOne()
                .sort({ createdAt: -1 });


        let patientNumber = 1001;


        if (lastPatient && lastPatient.patientId) {

            const lastNumber =
                parseInt(
                    lastPatient.patientId.replace("VC-", "")
                );


            if (!isNaN(lastNumber)) {
                patientNumber = lastNumber + 1;
            }
        }


        const patientId =
            `VC-${patientNumber}`;


        /* =========================
           CREATE PATIENT
        ========================= */

        const patient =
            await Patient.create({

                patientId,
                name,
                age,
                gender,
                phone,
                address,
                bloodGroup,
                emergencyContact

            });


        res.status(201).json({

            message:
                "Patient created successfully.",

            patient

        });


    } catch (error) {

        console.error(
            "Create patient error:",
            error
        );


        /* =========================
           DUPLICATE PATIENT ID
        ========================= */

        if (error.code === 11000) {

            return res.status(409).json({

                message:
                    "A patient with this ID already exists."

            });

        }


        /* =========================
           MONGOOSE VALIDATION ERROR
        ========================= */

        if (error.name === "ValidationError") {

            return res.status(400).json({

                message:
                    "Invalid patient data.",

                errors:
                    Object.values(error.errors)
                        .map(
                            validationError =>
                                validationError.message
                        )

            });

        }


        /* =========================
           SERVER ERROR
        ========================= */

        res.status(500).json({

            message:
                "Failed to create patient."

        });

    }
};


/* =========================
   GET ALL PATIENTS
========================= */

const getPatients = async (req, res) => {

    try {

        const patients =
            await Patient
                .find()
                .sort({ createdAt: -1 });


        res.status(200).json(patients);


    } catch (error) {

        console.error(
            "Get patients error:",
            error
        );


        res.status(500).json({

            message:
                "Failed to fetch patients."

        });

    }
};


/* =========================
   GET SINGLE PATIENT
========================= */

const getPatientById = async (req, res) => {

    try {

        const { id } = req.params;


        /* =========================
           CHECK MONGODB ID
        ========================= */

        if (!mongoose.Types.ObjectId.isValid(id)) {

            return res.status(400).json({

                message:
                    "Invalid patient ID."

            });

        }


        const patient =
            await Patient.findById(id);


        if (!patient) {

            return res.status(404).json({

                message:
                    "Patient not found."

            });

        }


        res.status(200).json(patient);


    } catch (error) {

        console.error(
            "Get patient error:",
            error
        );


        res.status(500).json({

            message:
                "Failed to fetch patient."

        });

    }
};


/* =========================
   UPDATE PATIENT
========================= */

const updatePatient = async (req, res) => {

    try {

        const { id } = req.params;


        /* =========================
           CHECK MONGODB ID
        ========================= */

        if (!mongoose.Types.ObjectId.isValid(id)) {

            return res.status(400).json({

                message:
                    "Invalid patient ID."

            });

        }


        const patient =
            await Patient.findByIdAndUpdate(

                id,

                req.body,

                {
                    new: true,
                    runValidators: true
                }

            );


        if (!patient) {

            return res.status(404).json({

                message:
                    "Patient not found."

            });

        }


        res.status(200).json({

            message:
                "Patient updated successfully.",

            patient

        });


    } catch (error) {

        console.error(
            "Update patient error:",
            error
        );


        /* =========================
           MONGOOSE VALIDATION ERROR
        ========================= */

        if (error.name === "ValidationError") {

            return res.status(400).json({

                message:
                    "Invalid patient data.",

                errors:
                    Object.values(error.errors)
                        .map(
                            validationError =>
                                validationError.message
                        )

            });

        }


        /* =========================
           SERVER ERROR
        ========================= */

        res.status(500).json({

            message:
                "Failed to update patient."

        });

    }
};


/* =========================
   DELETE PATIENT
========================= */

const deletePatient = async (req, res) => {

    try {

        const { id } = req.params;


        /* =========================
           CHECK MONGODB ID
        ========================= */

        if (!mongoose.Types.ObjectId.isValid(id)) {

            return res.status(400).json({

                message:
                    "Invalid patient ID."

            });

        }


        /* =========================
           CHECK PATIENT
        ========================= */

        const patient =
            await Patient.findById(id);


        if (!patient) {

            return res.status(404).json({

                message:
                    "Patient not found."

            });

        }


        /* =========================
           CHECK PATIENT VISITS
        ========================= */

        const visitCount =
            await Visit.countDocuments({

                patientId: id

            });


        if (visitCount > 0) {

            return res.status(409).json({

                message:
                    "This patient has visit records and cannot be deleted.",

                visitCount

            });

        }


        /* =========================
           DELETE PATIENT
        ========================= */

        await Patient.findByIdAndDelete(id);


        res.status(200).json({

            message:
                "Patient deleted successfully."

        });


    } catch (error) {

        console.error(
            "Delete patient error:",
            error
        );


        res.status(500).json({

            message:
                "Unable to delete patient."

        });

    }
};


/* =========================
   EXPORT CONTROLLERS
========================= */

/* =========================
   GET TODAY'S NEW PATIENTS
========================= */

const getTodaysPatients = async (req, res) => {

    try {

        const now = new Date();

        const startOfDay =
            new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate(),
                0, 0, 0, 0
            );

        const startOfTomorrow =
            new Date(
                now.getFullYear(),
                now.getMonth(),
                now.getDate() + 1,
                0, 0, 0, 0
            );

        const count =
            await Patient.countDocuments({
                createdAt: {
                    $gte: startOfDay,
                    $lt: startOfTomorrow
                }
            });

        res.status(200).json({
            count
        });

    } catch (error) {

        console.error(
            "Get today's patients error:",
            error
        );

        res.status(500).json({
            message:
                "Unable to load today's new patients."
        });
    }
};


/* =========================
   EXPORT CONTROLLERS
========================= */

module.exports = {

    createPatient,
    getPatients,
    getTodaysPatients,
    getPatientById,
    updatePatient,
    deletePatient

};