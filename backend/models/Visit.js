
const mongoose = require("mongoose");

const visitSchema = new mongoose.Schema(
    {
        patientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Patient",
            required: true
        },

        visitDate: {
            type: Date,
            required: true,
            default: Date.now,
            validate: {
                validator: value => !isNaN(value.getTime()),
                message: "Invalid visit date."
            }
        },

        symptoms: {
            type: String,
            trim: true,
            default: "",
            maxlength: [1000, "Symptoms cannot exceed 1000 characters."]
        },

        bloodPressure: {
            type: String,
            trim: true,
            default: "",
            validate: {
                validator: value =>
                    !value || /^\d{2,3}\/\d{2,3}$/.test(value),
                message: "Blood pressure must be in format 120/80."
            }
        },

       temperature: {
    type: Number,
    min: [0, "Temperature cannot be negative."],
    max: [115, "Temperature cannot exceed 115°F."],
    default: null
},

        weight: {
            type: Number,
            min: [0.1, "Weight must be greater than 0."],
            max: [500, "Weight cannot exceed 500 kg."],
            default: null
        },

        diagnosis: {
            type: String,
            trim: true,
            default: "",
            maxlength: [1000, "Diagnosis cannot exceed 1000 characters."]
        },

        doctorNotes: {
            type: String,
            trim: true,
            default: "",
            maxlength: [2000, "Doctor notes cannot exceed 2000 characters."]
        },

        prescription: {
            type: String,
            trim: true,
            default: "",
            maxlength: [2000, "Prescription cannot exceed 2000 characters."]
        },

        followUpDate: {
            type: Date,
            default: null,
            validate: {
                validator: value =>
                    !value || !isNaN(value.getTime()),
                message: "Invalid follow-up date."
            }
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Visit", visitSchema);
