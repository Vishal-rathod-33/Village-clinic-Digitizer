
(() => {
    "use strict";

    // Require an existing authenticated session.
    if (!localStorage.getItem("vcd_token")) {
        window.location.replace("login.html");
        return;
    }

    const fileInput = document.getElementById("ocrFile");
    const startButton = document.getElementById("startOcrBtn");
    const extractButton = document.getElementById("extractFieldsBtn");
    const continueButton = document.getElementById("useOcrDataBtn");

    const rawText = document.getElementById("ocrRawText");
    const message = document.getElementById("ocrMessage");

    const progressArea = document.getElementById("ocrProgressArea");
    const progress = document.getElementById("ocrProgress");
    const status = document.getElementById("ocrStatus");

    const preview = document.getElementById("ocrPreview");
    const imagePreview = document.getElementById("ocrImagePreview");
    const pdfPreview = document.getElementById("ocrPdfPreview");

    let selectedFile = null;
    let imageObjectUrl = null;

    if (window.pdfjsLib) {
        pdfjsLib.GlobalWorkerOptions.workerSrc =
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    }

    function setMessage(text, type = "") {
        message.textContent = text;
        message.className = type;
    }
// Set extracted values into HTML form fields
function setField(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.value = value || "";
    }
}
    // Enable extraction when text is typed or pasted manually
    rawText.addEventListener("input", () => {
        extractButton.disabled = !rawText.value.trim();
        continueButton.disabled = true;
    });

    fileInput.addEventListener("change", () => {
        selectedFile = fileInput.files[0] || null;

        startButton.disabled = !selectedFile;
        extractButton.disabled = true;
        continueButton.disabled = true;

        rawText.value = "";

        if (imageObjectUrl) {
            URL.revokeObjectURL(imageObjectUrl);
            imageObjectUrl = null;
        }

        imagePreview.classList.add("hidden");
        pdfPreview.classList.add("hidden");

        if (!selectedFile) return;

        const validType =
            selectedFile.type.startsWith("image/") ||
            selectedFile.type === "application/pdf";

        if (!validType || selectedFile.size > 10 * 1024 * 1024) {
            selectedFile = null;
            fileInput.value = "";
            startButton.disabled = true;

            setMessage(
                "Choose a JPG, PNG, WEBP or PDF file smaller than 10 MB.",
                "error"
            );
            return;
        }

        preview.classList.remove("hidden");

        if (selectedFile.type.startsWith("image/")) {
            imageObjectUrl = URL.createObjectURL(selectedFile);
            imagePreview.src = imageObjectUrl;
            imagePreview.classList.remove("hidden");
        } else {
            imagePreview.classList.add("hidden");
            pdfPreview.classList.add("hidden");
        }

        setMessage("Document selected. Ready for recognition.");
    });




    async function recognizeImage(worker, source) {
        let image;

        if (source instanceof HTMLCanvasElement) {
            image = source;
        } else {
            image = await createImageBitmap(source);
        }

        // Process the complete document instead of cropping a fixed area.
        const maxDimension = 3000;
        const scale = Math.min(
            2,
            maxDimension / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext("2d", {
            willReadFrequently: true
        });

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);

        context.drawImage(
            image,
            0,
            0,
            canvas.width,
            canvas.height
        );

        // Improve contrast while preserving handwritten ink details.
        const imageData = context.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
        );

        const pixels = imageData.data;

        for (let i = 0; i < pixels.length; i += 4) {
            const gray =
                0.299 * pixels[i] +
                0.587 * pixels[i + 1] +
                0.114 * pixels[i + 2];

            const enhanced = Math.max(
                0,
                Math.min(255, (gray - 128) * 1.25 + 128)
            );

            pixels[i] = enhanced;
            pixels[i + 1] = enhanced;
            pixels[i + 2] = enhanced;
        }

        context.putImageData(imageData, 0, 0);

        // Remove the old temporary debug preview, if present.
        document.getElementById("ocrDebugTitle")?.remove();
        document.getElementById("ocrDebugCrop")?.remove();

        console.log("OCR full image dimensions:", image.width, image.height);
        console.log("OCR processed dimensions:", canvas.width, canvas.height);

        const result = await worker.recognize(canvas);

        return result.data.text || "";
    }




    async function recognizePdf(worker, file) {
        if (!window.pdfjsLib) {
            throw new Error("PDF.js did not load. Check your internet connection.");
        }

        const pdf = await pdfjsLib.getDocument({
            data: await file.arrayBuffer()
        }).promise;

        if (pdf.numPages > 5) {
            throw new Error(
                "This first version supports up to 5 PDF pages. Split larger PDFs and upload them separately."
            );
        }

        let combinedText = "";

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
            status.textContent =
                `Preparing PDF page ${pageNumber} of ${pdf.numPages}...`;

            const page = await pdf.getPage(pageNumber);
            const viewport = page.getViewport({ scale: 1.5 });

            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");

            canvas.width = viewport.width;
            canvas.height = viewport.height;

            await page.render({
                canvasContext: context,
                viewport
            }).promise;

            if (pageNumber === 1) {
                pdfPreview.width = canvas.width;
                pdfPreview.height = canvas.height;
                pdfPreview.getContext("2d").drawImage(canvas, 0, 0);
                pdfPreview.classList.remove("hidden");
            }

            const pageText = await recognizeImage(worker, canvas);

            combinedText +=
                `\n--- PDF Page ${pageNumber} ---\n${pageText}\n`;
        }

        return combinedText;
    }

    startButton.addEventListener("click", async () => {
        if (!selectedFile) return;

        if (!window.Tesseract) {
            setMessage(
                "OCR library did not load. Check your internet connection.",
                "error"
            );
            return;
        }

        startButton.disabled = true;
        extractButton.disabled = true;
        continueButton.disabled = true;

        progressArea.classList.remove("hidden");
        progress.value = 0;

        let worker;

        try {
            status.textContent = "Loading English recognition data...";

            worker = await Tesseract.createWorker("eng", 1, {
                logger: (info) => {
                    if (info.status) {
                        status.textContent = info.status;
                    }

                    if (typeof info.progress === "number") {
                        progress.value = Math.round(info.progress * 100);
                    }
                }
            });
            await worker.setParameters({
                tessedit_pageseg_mode: "6",
                preserve_interword_spaces: "1"
            });
            let text;

            if (selectedFile.type === "application/pdf") {
                text = await recognizePdf(worker, selectedFile);
            } else {
                text = await recognizeImage(worker, selectedFile);
            }

            rawText.value = text.trim();

            if (!rawText.value) {
                throw new Error("No text was recognized. Try a clearer document.");
            }

            extractButton.disabled = false;
            setMessage(
                "Text recognition completed. Review the recognized text.",
                "success"
            );

        } catch (error) {
            console.error("OCR error:", error);
            setMessage(error.message || "OCR failed.", "error");

        } finally {
            if (worker) {
                await worker.terminate();
            }

            startButton.disabled = !selectedFile;
            progressArea.classList.add("hidden");
        }
    });


    function findValue(text, labels) {

        const lines = text
            .replace(/\r/g, "\n")
            .split("\n")
            .map(line => line.trim())
            .filter(Boolean);

        // All known patient and visit labels
        const allLabels = [
            "patient\\s*name",
            "full\\s*name",
            "name",
            "age",
            "gender",
            "sex",
            "phone\\s*number",
            "mobile\\s*number",
            "phone",
            "mobile",
            "blood\\s*group",
            "blood\\s*type",
            "address",
            "emergency\\s*contact",
            "emergency\\s*phone",
            "visit\\s*date",
            "date\\s*of\\s*visit",
            "symptoms",
            "chief\\s*complaints?",
            "complaints",
            "blood\\s*pressure",
            "bp",
            "temperature",
            "temp",
            "body\\s*weight",
            "weight",
            "provisional\\s*diagnosis",
            "diagnosis",
            "doctor'?s?\\s*notes",
            "doctor\\s*note",
            "notes",
            "prescription",
            "medicines",
            "medication",
            "medicine",
            "follow[-\\s]*up\\s*date",
            "next\\s*visit"
        ];

        // Check whether a line starts with another field label
        function isAnotherLabel(line) {
            return allLabels.some(label => {
                const regex = new RegExp(
                    "^\\s*(?:" + label + ")\\s*[:\\-]?",
                    "i"
                );

                return regex.test(line);
            });
        }

        // Search for the requested field
        for (let i = 0; i < lines.length; i++) {

            for (const label of labels) {

                const regex = new RegExp(
                    "^\\s*(?:" + label + ")\\s*[:\\-]?\\s*(.*?)\\s*$",
                    "i"
                );

                const match = lines[i].match(regex);

                if (!match) continue;

                let value = match[1].trim();

                // Remove another field label if it appears on the same line
                for (const nextLabel of allLabels) {

                    const nextRegex = new RegExp(
                        "\\s+(?:" + nextLabel + ")\\s*[:\\-]?.*$",
                        "i"
                    );

                    value = value.replace(nextRegex, "").trim();
                }

                // If value is on the next line, check that it is not another label
                if (!value && lines[i + 1] && !isAnotherLabel(lines[i + 1])) {
                    value = lines[i + 1].trim();
                }

                return value.replace(/^[:\\-\s]+|[:\\-\s]+$/g, "");
            }
        }

        return "";
    }
    function extractPatientFields(text) {
        const name = findValue(text, [
            "patient\\s*name",
            "full\\s*name",
            "name"
        ]);

        const ageText = findValue(text, ["age"]);
        const genderText = findValue(text, ["gender", "sex"]);

        const phoneText = findValue(text, [
            "mobile\\s*number",
            "phone\\s*number",
            "mobile",
            "phone"
        ]);

        const address = findValue(text, ["address"]);

        const bloodGroupText = findValue(text, [
            "blood\\s*group",
            "blood\\s*type"
        ]);

        const emergencyContactText = findValue(text, [
            "emergency\\s*contact",
            "emergency\\s*phone"
        ]);

        const ageMatch = ageText.match(/\b\d{1,3}\b/);
        const phoneMatch = phoneText.replace(/\D/g, "").match(/\d{10}/);
        const emergencyMatch = emergencyContactText
            .replace(/\D/g, "")
            .match(/\d{10}/);

        let gender = "";

        if (/female/i.test(genderText)) {
            gender = "Female";
        } else if (/\bmale\b/i.test(genderText)) {
            gender = "Male";
        } else if (/\bother\b/i.test(genderText)) {
            gender = "Other";
        }

        const bloodMatch = bloodGroupText.match(
            /(AB[+-]|A[+-]|B[+-]|O[+-])/i
        );

        return {
            name: name.replace(/^[\s:.-]+|[\s:.-]+$/g, ""),
            age: ageMatch ? ageMatch[0] : "",
            gender,
            phone: phoneMatch ? phoneMatch[0] : "",
            address: address.replace(/^[\s:.-]+|[\s:.-]+$/g, ""),
            bloodGroup: bloodMatch
                ? bloodMatch[0].toUpperCase()
                : "",
            emergencyContact: emergencyMatch
                ? emergencyMatch[0]
                : ""
        };
    }
    // Convert recognized dates into YYYY-MM-DD for HTML date inputs
    // function convertOcrDate(value) {
    //     if (!value) return "";

    //     const cleaned = value.trim();

    //     // Format: YYYY-MM-DD
    //     let match = cleaned.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);

    //     if (match) {
    //         const [, year, month, day] = match;
    //         return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    //     }

    //     // Format: DD/MM/YYYY or DD-MM-YYYY
    //     match = cleaned.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);

    //     if (match) {
    //         const [, day, month, year] = match;

    //         const d = Number(day);
    //         const m = Number(month);

    //         if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
    //             return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
    //         }
    //     }

    //     return "";
    // }

    // Convert OCR date into YYYY-MM-DD
    function convertOcrDate(value) {
        if (!value) return "";

        const cleaned = value.trim();

        let match = cleaned.match(
            /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/
        );

        if (match) {
            const [, year, month, day] = match;
            return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
        }

        match = cleaned.match(
            /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/
        );

        if (match) {
            const [, day, month, year] = match;

            if (
                Number(day) >= 1 && Number(day) <= 31 &&
                Number(month) >= 1 && Number(month) <= 12
            ) {
                return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
            }
        }

        return "";
    }

    // Extract a number from values such as "98.6 F" or "65 kg"
    function extractTemperatureF(value) {
        if (!value) return "";

        const match = String(value).match(
            /(-?\d+(?:\.\d+)?)\s*°?\s*([CF])?/i
        );

        if (!match) return "";

        const temperature = Number(match[1]);
        const unit = (match[2] || "F").toUpperCase();

        if (unit === "C") {
            return ((temperature * 9 / 5) + 32).toFixed(1);
        }

        return temperature.toString();
    }

    // Extract numeric values such as "68 kg"
    function extractNumber(value) {
        if (!value) return "";

        const match = String(value).match(
            /-?\d+(?:\.\d+)?/
        );

        if (!match) return "";

        return match[0];
    }
    // Extract visit information from OCR text
    function extractVisitFields(text) {
        return {
            visitDate: convertOcrDate(
                findValue(text, [
                    "visit date",
                    "date of visit"
                ])
            ),

            symptoms: findValue(text, [
                "symptoms",
                "chief complaint",
                "chief complaints",
                "complaints"
            ]),

            bloodPressure: findValue(text, [
                "blood pressure",
                "bp"
            ]),

            temperature: extractTemperatureF(
                findValue(text, ["temperature", "temp"])
            ),
            weight: extractNumber(
                findValue(text, [
                    "weight",
                    "body weight"
                ])
            ),

            diagnosis: findValue(text, [
                "diagnosis",
                "provisional diagnosis"
            ]),

            doctorNotes: findValue(text, [
                "doctor notes",
                "doctor's notes",
                "doctor note",
                "notes"
            ]),

            prescription: findValue(text, [
                "prescription",
                "medicines",
                "medication",
                "medicine"
            ]),

            followUpDate: convertOcrDate(
                findValue(text, [
                    "follow-up date",
                    "follow up date",
                    "next visit"
                ])
            )
        };
    }

    extractButton.addEventListener("click", () => {
        console.log("STEP 1: Extract button clicked");

        console.log("STEP 2: Raw text:", rawText.value);

        if (!rawText.value.trim()) {
            console.log("STEP 3: Raw text is empty");
            return;
        }

        console.log("STEP 4: Starting extraction");

        // Extract patient information
        const data = extractPatientFields(rawText.value);

        setField("ocrName", data.name);
        setField("ocrAge", data.age);
        setField("ocrGender", data.gender);
        setField("ocrPhone", data.phone);
        setField("ocrAddress", data.address);
        setField("ocrBloodGroup", data.bloodGroup);
        setField("ocrEmergencyContact", data.emergencyContact);

        // Extract visit information
        const visitData = extractVisitFields(rawText.value);
        console.log("VISIT OCR DATA:", visitData);

        console.log("HTML FIELD CHECK:", {
            visitDate: !!document.getElementById("ocrVisitDate"),
            symptoms: !!document.getElementById("ocrSymptoms"),
            bloodPressure: !!document.getElementById("ocrBloodPressure"),
            temperature: !!document.getElementById("ocrTemperature"),
            weight: !!document.getElementById("ocrWeight"),
            diagnosis: !!document.getElementById("ocrDiagnosis"),
            doctorNotes: !!document.getElementById("ocrDoctorNotes"),
            prescription: !!document.getElementById("ocrPrescription"),
            followUpDate: !!document.getElementById("ocrFollowUpDate")
        });
        console.log("VISIT OCR DATA:", visitData);
        setField("ocrVisitDate", visitData.visitDate);
        setField("ocrSymptoms", visitData.symptoms);
        setField("ocrBloodPressure", visitData.bloodPressure);
        setField("ocrTemperature", visitData.temperature);
        setField("ocrWeight", visitData.weight);
        setField("ocrDiagnosis", visitData.diagnosis);
        setField("ocrDoctorNotes", visitData.doctorNotes);
        setField("ocrPrescription", visitData.prescription);
        setField("ocrFollowUpDate", visitData.followUpDate);

        continueButton.disabled = false;

        setMessage(
            "Patient and visit fields extracted. Verify every value before continuing.",
            "success"
        );
    });

    continueButton.addEventListener("click", () => {

        // Collect patient information
        const patientDraft = {
            name: document.getElementById("ocrName").value.trim(),
            age: document.getElementById("ocrAge").value,
            gender: document.getElementById("ocrGender").value,
            phone: document.getElementById("ocrPhone").value.trim(),
            address: document.getElementById("ocrAddress").value.trim(),
            bloodGroup: document.getElementById("ocrBloodGroup").value,
            emergencyContact: document.getElementById("ocrEmergencyContact").value.trim()
        };

        // Validate required patient information
        if (!patientDraft.name || !patientDraft.age || !patientDraft.gender) {
            setMessage(
                "Please verify at least name, age and gender before continuing.",
                "error"
            );
            return;
        }

        // Collect visit information
        const visitDraft = {
            visitDate: document.getElementById("ocrVisitDate").value,
            symptoms: document.getElementById("ocrSymptoms").value.trim(),
            bloodPressure: document.getElementById("ocrBloodPressure").value.trim(),
            temperature: document.getElementById("ocrTemperature").value,
            weight: document.getElementById("ocrWeight").value,
            diagnosis: document.getElementById("ocrDiagnosis").value.trim(),
            doctorNotes: document.getElementById("ocrDoctorNotes").value.trim(),
            prescription: document.getElementById("ocrPrescription").value.trim(),
            followUpDate: document.getElementById("ocrFollowUpDate").value
        };

        // Store patient draft
        sessionStorage.setItem(
            "vcd_ocr_patient_draft",
            JSON.stringify(patientDraft)
        );

        // Store visit draft separately
        sessionStorage.setItem(
            "vcd_ocr_visit_draft",
            JSON.stringify(visitDraft)
        );

        setMessage("Patient and visit information saved temporarily.", "success");

        // Continue to existing patient page
        window.location.href = "index.html#patients";
    });

    const logoutButton = document.getElementById("logoutBtn");

    if (logoutButton) {
        logoutButton.addEventListener("click", () => {
            localStorage.removeItem("vcd_token");
            localStorage.removeItem("vcd_user");
            window.location.replace("login.html");
        });
    }
})();
