// Protect patient details page
(function requireLogin() {
    const token = localStorage.getItem("vcd_token");

    if (!token) {
        window.location.replace("login.html");
    }
})();
const API_URL = "http://localhost:5000/api";

function getAuthHeaders(extraHeaders = {}) {
    const token = localStorage.getItem("vcd_token");

    if (!token) {
        window.location.replace("login.html");
        throw new Error("Authentication required. Please log in.");
    }

    return {
        ...extraHeaders,
        Authorization: `Bearer ${token}`
    };
}

/* =========================
   GET LOCAL TODAY DATE
========================= */

function getLocalDateString() {

    const now = new Date();

    const year =
        now.getFullYear();

    const month =
        String(
            now.getMonth() + 1
        ).padStart(2, "0");

    const day =
        String(
            now.getDate()
        ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}
/* =========================
   GET PATIENT ID
========================= */

const urlParams =
    new URLSearchParams(window.location.search);

const patientMongoId =
    urlParams.get("id");


/* =========================
   ELEMENTS
========================= */

const loading =
    document.getElementById("loading");

const patientContent =
    document.getElementById("patientContent");

const visitForm =
    document.getElementById("visitForm");

const visitHistory =
    document.getElementById("visitHistory");


/* =========================
   LOAD PATIENT
========================= */


async function loadPatient() {
    if (!patientMongoId) {
        showError("Patient ID was not provided.");
        return;
    }

    // If offline, load the cached patient immediately.
    if (!navigator.onLine) {
        await loadCachedPatient();
        return;
    }

    try {
        const response = await fetchWithAuth(
            `${API_URL}/patients/${encodeURIComponent(patientMongoId)}`,
            {
                headers: getAuthHeaders()
            }
        );

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.message || "Patient not found.");
        }

        const patient = await response.json();

        try {
            await VCDDatabase.put("patients", patient);
        } catch (error) {
            console.error("Patient caching failed:", error);
        }

        displayPatient(patient);

    } catch (error) {
        console.error("Patient loading error:", error);

        if (
            !localStorage.getItem("vcd_token") ||
            error.message === "Session expired. Please log in again."
        ) {
            return;
        }

        await loadCachedPatient();
    }
}

async function loadCachedPatient() {
    try {
        const cachedPatient = await VCDDatabase.get(
            "patients",
            patientMongoId
        );

        if (cachedPatient) {
            displayPatient(cachedPatient);
            console.log("Patient loaded from IndexedDB:", cachedPatient.patientId);
            return;
        }

        showError(
            "Patient is not available offline. Open this patient online first."
        );
    } catch (error) {
        console.error("Unable to load cached patient:", error);
        showError("Unable to load the patient from local storage.");
    }
}


async function fetchWithAuth(url, options = {}) {
    const response = await fetch(url, options);

    if (response.status === 401) {
        localStorage.removeItem("vcd_token");
        localStorage.removeItem("vcd_user");
        window.location.replace("login.html");
        throw new Error("Session expired. Please log in again.");
    }

    return response;
}


/* =========================
   DISPLAY PATIENT
========================= */

function displayPatient(patient) {

    document.getElementById(
        "patientId"
    ).textContent =
        patient.patientId || "-";


    document.getElementById(
        "patientName"
    ).textContent =
        patient.name || "-";


    document.getElementById(
        "patientAge"
    ).textContent =
        patient.age ?? "-";


    document.getElementById(
        "patientGender"
    ).textContent =
        patient.gender || "-";


    document.getElementById(
        "patientPhone"
    ).textContent =
        patient.phone || "-";


    document.getElementById(
        "patientBloodGroup"
    ).textContent =
        patient.bloodGroup || "-";


    document.getElementById(
        "patientEmergency"
    ).textContent =
        patient.emergencyContact || "-";


    document.getElementById(
        "patientAddress"
    ).textContent =
        patient.address || "-";


    loading.classList.add("hidden");

    patientContent.classList.remove("hidden");
}


/* =========================
   SHOW ERROR
========================= */

function showError(message) {

    loading.innerHTML = `

        <h3>
            ${message}
        </h3>

        <br>

        <button
            class="secondary-btn"
            onclick="goBack()"
        >
            ← Go Back
        </button>

    `;
}


/* =========================
   GO BACK
========================= */

/* =========================
   GO BACK
========================= */

function goBack() {

    window.location.href =
        "index.html#patients";
}


/* =========================
   EDIT CURRENT PATIENT
========================= */

function editCurrentPatient() {

    if (!patientMongoId) {

        console.error(
            "Patient ID is missing."
        );

        return;
    }


    window.location.href =
        `index.html?editPatient=${encodeURIComponent(patientMongoId)}#patients`;
}


/* =========================
   RECORD VISIT
========================= */

function recordVisit() {

    const visitFormSection =
        document.getElementById(
            "visitFormSection"
        );

    if (!visitFormSection) {

        console.error(
            "Visit form section not found."
        );

        return;
    }


    visitFormSection.classList.remove(
        "hidden"
    );


    visitFormSection.scrollIntoView({
        behavior: "smooth"
    });


    // Set today's date automatically

    const today =
        getLocalDateString();


    const visitDate =
        document.getElementById(
            "visitDate"
        );


    if (visitDate) {

        visitDate.value =
            today;

    }
}


/* =========================
   CLOSE VISIT FORM
========================= */

function closeVisitForm() {

    const visitFormSection =
        document.getElementById(
            "visitFormSection"
        );


    if (visitFormSection) {

        visitFormSection.classList.add(
            "hidden"
        );

    }


    if (visitForm) {

        visitForm.reset();

    }


    const visitFormMessage =
        document.getElementById(
            "visitFormMessage"
        );


    if (visitFormMessage) {

        visitFormMessage.textContent =
            "";

    }
}


/* =========================
   SAVE / UPDATE VISIT
========================= */


if (visitForm) {
    visitForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const visitFormMessage =
            document.getElementById("visitFormMessage");

        const submitButton =
            visitForm.querySelector('button[type="submit"]');

        if (!patientMongoId) {
            visitFormMessage.textContent = "Patient ID is missing.";
            return;
        }

        const editingVisitId = visitForm.dataset.editingId;

       

        const visitData = {
            patientId: patientMongoId,
            visitDate: document.getElementById("visitDate").value,
            symptoms: document.getElementById("symptoms").value.trim(),
            bloodPressure: document.getElementById("bloodPressure").value.trim(),
            temperature: document.getElementById("temperature").value
                ? Number(document.getElementById("temperature").value)
                : null,
            weight: document.getElementById("weight").value
                ? Number(document.getElementById("weight").value)
                : null,
            diagnosis: document.getElementById("diagnosis").value.trim(),
            doctorNotes: document.getElementById("doctorNotes").value.trim(),
            prescription: document.getElementById("prescription").value.trim(),
            followUpDate:
                document.getElementById("followUpDate").value || null
        };

        if (!visitData.visitDate) {
            visitFormMessage.textContent = "Visit date is required.";
            return;
        }

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Saving...";
        }

        try {
            // Update an existing visit locally when offline.
if (editingVisitId && !navigator.onLine) {

    const cachedVisit = await VCDDatabase.get(
        "visits",
        editingVisitId
    );

    if (!cachedVisit) {
        throw new Error(
            "Visit not found in offline storage."
        );
    }

    const updatedVisit = {
        ...cachedVisit,
        ...visitData,
        _id: editingVisitId,
        pendingSync: false,
        pendingUpdate: true,
        updatedAt: new Date().toISOString()
    };

    await VCDDatabase.put("visits", updatedVisit);
sessionStorage.removeItem("vcd_ocr_visit_draft");
    visitForm.reset();
    visitForm.dataset.editingId = "";

    document.getElementById("visitDate").value =
        getLocalDateString();

    const visitFormTitle =
        document.getElementById("visitFormTitle");

    if (visitFormTitle) {
        visitFormTitle.textContent = "Record New Visit";
    }

    visitFormMessage.textContent =
        "Visit updated on this device. Waiting for synchronization.";

    await loadVisitHistory();
    return;
}
            // A new visit can be saved locally when offline.
            if (!editingVisitId && !navigator.onLine) {
                const cachedPatient = await VCDDatabase.get(
                    "patients",
                    patientMongoId
                );

                if (!cachedPatient) {
                    throw new Error(
                        "Patient not found in local storage. Please open the patient again."
                    );
                }

                const localVisit = {
                    ...visitData,
                    _id: `local-${crypto.randomUUID()}`,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    pendingSync: true
                };

                await VCDDatabase.put("visits", localVisit);
sessionStorage.removeItem("vcd_ocr_visit_draft");
                visitForm.reset();
                visitForm.dataset.editingId = "";
                document.getElementById("visitDate").value =
                    getLocalDateString();

                visitFormMessage.textContent =
                    "Visit saved on this device. It is waiting to synchronize.";

                await loadVisitHistory();
                return;
            }

            // Existing online create/update behavior.
            const isEditing = Boolean(editingVisitId);

            const response = await fetchWithAuth(
                isEditing
                    ? `${API_URL}/visits/${encodeURIComponent(editingVisitId)}`
                    : `${API_URL}/visits`,
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: getAuthHeaders({
                        "Content-Type": "application/json"
                    }),
                    body: JSON.stringify(visitData)
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    (isEditing
                        ? "Unable to update visit."
                        : "Unable to save visit.")
                );
            }

            const savedVisit = data.visit || data; 
if (savedVisit._id) {
    sessionStorage.removeItem("vcd_ocr_visit_draft");
}
            // Cache the server-confirmed visit.
            if (savedVisit._id) {
                await VCDDatabase.put("visits", {
                    ...savedVisit,
                    pendingSync: false
                });
            }

            visitForm.reset();
            visitForm.dataset.editingId = "";
            document.getElementById("visitDate").value =
                getLocalDateString();

            const visitFormTitle =
                document.getElementById("visitFormTitle");

            if (visitFormTitle) {
                visitFormTitle.textContent = "Record New Visit";
            }

            if (submitButton) {
                submitButton.textContent = "Save Visit";
            }

            visitFormMessage.textContent = isEditing
                ? "Visit updated successfully."
                : "Visit saved successfully.";

            await loadVisitHistory();

        } catch (error) {
            console.error("Save/update visit error:", error);
            visitFormMessage.textContent =
                error.message || "Unable to save visit.";
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent =
                    visitForm.dataset.editingId
                        ? "Update Visit"
                        : "Save Visit";
            }
        }
    });
}

/* =========================
   LOAD VISIT HISTORY
========================= */





async function loadVisitHistory() {
    if (!visitHistory) {
        console.error("Visit history element not found.");
        return;
    }

    if (!patientMongoId) {
        visitHistory.textContent = "Patient ID is missing.";
        return;
    }

    visitHistory.innerHTML = "<h3>Loading visit records...</h3>";

    try {
        // OFFLINE: Load visits from IndexedDB.
        if (!navigator.onLine) {
            const cachedVisits =
                await VCDDatabase.getVisitsForPatient(patientMongoId);

            displayVisitHistory(cachedVisits);
            return;
        }

        // ONLINE: Get the latest visits from the server.
        const response = await fetchWithAuth(
            `${API_URL}/visits/patient/${encodeURIComponent(patientMongoId)}`,
            {
                headers: getAuthHeaders()
            }
        );

        const data = await response.json().catch(() => []);

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to load visit history."
            );
        }

        if (!Array.isArray(data)) {
            throw new Error("Invalid visit-history response.");
        }

        // Read locally cached visits for this patient.
        const cachedVisits =
            await VCDDatabase.getVisitsForPatient(patientMongoId);

        // Get IDs of visits returned by the server.
        const serverVisitIds = new Set(
            data.map(visit => String(visit._id))
        );

        // Remove only old synchronized records that no longer
        // exist on the server. Preserve pending offline visits.
        for (const cachedVisit of cachedVisits) {
            const existsOnServer =
                serverVisitIds.has(String(cachedVisit._id));

            if (
                !existsOnServer &&
                cachedVisit.pendingSync !== true
            ) {
                await VCDDatabase.remove(
                    "visits",
                    cachedVisit._id
                );

                console.log(
                    "Removed stale cached visit:",
                    cachedVisit._id
                );
            }
        }

        // Update IndexedDB with the latest server records.
        if (data.length > 0) {
            await VCDDatabase.putMany("visits", data);
        }

        // Also show unsynchronized offline visits.
        const pendingVisits = cachedVisits.filter(
            visit =>
                visit.pendingSync === true &&
                !serverVisitIds.has(String(visit._id))
        );

        displayVisitHistory([
            ...data,
            ...pendingVisits
        ]);

    } catch (error) {
        console.error("Load visit history error:", error);

        visitHistory.innerHTML = `
            <div class="empty-state">
                <h3>Visit history unavailable</h3>
                <p>${error.message}</p>
            </div>
        `;
    }
}






/* =========================
   DISPLAY VISIT HISTORY
========================= */

function displayVisitHistory(visits) {
    if (!visits || visits.length === 0) {
        visitHistory.innerHTML = `
            <div class="empty-state">
                <h3>
                    No Visit Records Yet
                </h3>
                <p>
                    This patient does not have
                    any visit records yet.
                </p>
            </div>
        `;
        return;
    }

    visitHistory.innerHTML = `
        <h3>
            ${visits.length}
            Visit${visits.length === 1 ? "" : "s"}
            Found
        </h3>
    `;

    visits.forEach(function (visit) {

        const visitCard =
            document.createElement("div");

        visitCard.className =
            "visit-card";

        const visitDate =
            visit.visitDate
                ? new Date(
                    visit.visitDate
                ).toLocaleDateString()
                : "-";

        const followUpDate =
            visit.followUpDate
                ? new Date(
                    visit.followUpDate
                ).toLocaleDateString()
                : "-";

        visitCard.innerHTML = `
            <div class="visit-card-header">

                <h3>
                    Clinic Visit
                </h3>

                <span>
                    ${visitDate}
                </span>

            </div>

            <div class="visit-details">

                <div>
                    <strong>
                        Symptoms
                    </strong>
                    <p>
                        ${visit.symptoms || "-"}
                    </p>
                </div>

                <div>
                    <strong>
                        Blood Pressure
                    </strong>
                    <p>
                        ${visit.bloodPressure || "-"}
                    </p>
                </div>

                <div>
                    <strong>
                        Temperature
                    </strong>
                    <p>
                        ${visit.temperature !== null &&
                visit.temperature !== undefined
                ? visit.temperature + " °F"
                : "-"
            }
                    </p>
                </div>

                <div>
                    <strong>
                        Weight
                    </strong>
                    <p>
                        ${visit.weight !== null &&
                visit.weight !== undefined
                ? visit.weight + " kg"
                : "-"
            }
                    </p>
                </div>

                <div>
                    <strong>
                        Diagnosis
                    </strong>
                    <p>
                        ${visit.diagnosis || "-"}
                    </p>
                </div>

                <div>
                    <strong>
                        Doctor Notes
                    </strong>
                    <p>
                        ${visit.doctorNotes || "-"}
                    </p>
                </div>

                <div>
                    <strong>
                        Prescription
                    </strong>
                    <p>
                        ${visit.prescription || "-"}
                    </p>
                </div>

                <div>
                    <strong>
                        Follow-up Date
                    </strong>
                    <p>
                        ${followUpDate}
                    </p>
                </div>

            </div>

            <div class="visit-actions">

                <button
                    type="button"
                    class="edit-visit-btn"
                    onclick="editVisit('${visit._id}')"
                >
                    Edit
                </button>

                <button
                    type="button"
                    class="delete-visit-btn"
                    onclick="deleteVisit('${visit._id}')"
                >
                    Delete
                </button>

            </div>
        `;

        visitHistory.appendChild(
            visitCard
        );
    });
}

/* =========================
   EDIT VISIT
========================= */


async function editVisit(visitId) {
    const visitFormSection =
        document.getElementById("visitFormSection");

    const visitFormMessage =
        document.getElementById("visitFormMessage");

    if (!visitFormSection) {
        console.error("Visit form section not found.");
        return;
    }

    try {
        visitFormMessage.textContent = "Loading visit...";

        let visit;

        if (!navigator.onLine) {
            // Load visit from IndexedDB when offline.
            const cachedVisits =
                await VCDDatabase.getVisitsForPatient(patientMongoId);

            visit = cachedVisits.find(
                v => String(v._id) === String(visitId)
            );

            if (!visit) {
                throw new Error("Visit not found in offline storage.");
            }
        } else {
            // Load visit from the server when online.
            const response = await fetchWithAuth(
                `${API_URL}/visits/${encodeURIComponent(visitId)}`,
                {
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to load visit."
                );
            }

            visit = data.visit || data;

            await VCDDatabase.put("visits", visit);
        }

        document.getElementById("visitDate").value =
            visit.visitDate
                ? new Date(visit.visitDate).toISOString().split("T")[0]
                : "";

        document.getElementById("symptoms").value =
            visit.symptoms || "";

        document.getElementById("bloodPressure").value =
            visit.bloodPressure || "";

        document.getElementById("temperature").value =
            visit.temperature ?? "";

        document.getElementById("weight").value =
            visit.weight ?? "";

        document.getElementById("diagnosis").value =
            visit.diagnosis || "";

        document.getElementById("doctorNotes").value =
            visit.doctorNotes || "";

        document.getElementById("prescription").value =
            visit.prescription || "";

        document.getElementById("followUpDate").value =
            visit.followUpDate
                ? new Date(visit.followUpDate).toISOString().split("T")[0]
                : "";

        visitForm.dataset.editingId = visitId;

        document.getElementById("visitFormTitle").textContent =
            "Edit Visit";

        visitForm.querySelector('button[type="submit"]').textContent =
            "Update Visit";

        visitFormMessage.textContent = navigator.onLine
            ? "Editing visit..."
            : "Offline mode: Editing locally stored visit.";

        visitFormSection.classList.remove("hidden");

        visitFormSection.scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {
        console.error("Edit visit error:", error);
        visitFormMessage.textContent =
            error.message || "Unable to load visit.";
    }
}

/* =========================
   DELETE VISIT
========================= */

async function deleteVisit(visitId) {

    const confirmed =
        confirm(
            "Are you sure you want to delete this visit?"
        );

    if (!confirmed) {
        return;
    }

    try {

        const response =
            await fetchWithAuth(
                `${API_URL}/visits/${encodeURIComponent(visitId)}`,

                {
                    method: "DELETE",
                    headers: getAuthHeaders()
                }

            );

        const data =
            await response.json()
                .catch(() => ({}));

        console.log(
            "Delete response:",
            data
        );

        if (!response.ok) {
            throw new Error(
                data.message ||
                "Unable to delete visit."
            );
        }

        alert(
            "Visit deleted successfully."
        );

        await loadVisitHistory();

    } catch (error) {

        console.error(
            "Delete visit error:",
            error
        );

        alert(
            error.message ||
            "Unable to delete visit."
        );
    }
}


/* =========================
   LOAD OCR VISIT DRAFT
========================= */

function loadOcrVisitDraft() {

    const savedDraft = sessionStorage.getItem(
        "vcd_ocr_visit_draft"
    );

    if (!savedDraft) {
        console.log("No OCR visit draft found.");
        return;
    }

    try {

        const data = JSON.parse(savedDraft);

        const visitFormSection =
            document.getElementById("visitFormSection");

        if (!visitFormSection || !visitForm) {
            console.error("Visit form not found.");
            return;
        }

        // Open the existing visit form
        visitFormSection.classList.remove("hidden");

        // Fill the existing form
        document.getElementById("visitDate").value =
            data.visitDate || "";

        document.getElementById("symptoms").value =
            data.symptoms || "";

        document.getElementById("bloodPressure").value =
            data.bloodPressure || "";

        document.getElementById("temperature").value =
            data.temperature || "";

        document.getElementById("weight").value =
            data.weight || "";

        document.getElementById("diagnosis").value =
            data.diagnosis || "";

        document.getElementById("doctorNotes").value =
            data.doctorNotes || "";

        document.getElementById("prescription").value =
            data.prescription || "";

        document.getElementById("followUpDate").value =
            data.followUpDate || "";

        document.getElementById("visitFormMessage").textContent =
            "OCR data loaded. Verify all information and click Save Visit.";

        console.log("OCR VISIT DRAFT LOADED:", data);

        visitFormSection.scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {

        console.error("OCR visit draft loading failed:", error);

    }
}
/* =========================
   INITIAL LOAD
========================= */

document.addEventListener(
    "DOMContentLoaded",
    async function () {

        await loadPatient();

        await loadVisitHistory();

        loadOcrVisitDraft();

    }
);