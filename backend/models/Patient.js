const mongoose = require("mongoose");

const patientSchema = new mongoose.Schema(
    {
        patientId: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        name: {
            type: String,
            required: true,
            trim: true
        },

        age: {
            type: Number,
            required: true,
            min: 0,
            max: 120
        },

        gender: {
            type: String,
            required: true,
            enum: ["Male", "Female", "Other"]
        },

       phone: {
    type: String,
    required: [true, "Phone number is required."],
    trim: true,
    match: [/^[0-9]{10}$/, "Phone number must contain exactly 10 digits."]
},

        address: {
            type: String,
            trim: true
        },

        bloodGroup: {
            type: String,
            enum: [
                "A+",
                "A-",
                "B+",
                "B-",
                "AB+",
                "AB-",
                "O+",
                "O-"
            ]
        },

       emergencyContact: {
    type: String,
    trim: true,
    validate: {
        validator: function (value) {
            return !value || /^[0-9]{10}$/.test(value);
        },
        message: "Emergency contact must contain exactly 10 digits."
    }
}
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("Patient", patientSchema);