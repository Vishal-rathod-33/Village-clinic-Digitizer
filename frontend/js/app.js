
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("./service-worker.js")
            .then(() => {
                console.log("VCD service worker registered.");
            })
            .catch((error) => {
                console.error(
                    "Service worker registration failed:",
                    error
                );
            });
    });
}

// Protect dashboard page
(function requireLogin() {
    const token = localStorage.getItem("vcd_token");

    if (!token) {
        window.location.replace("login.html");
    }
})();
const API_URL = "http://localhost:5000/api";
// Convert special characters into safe HTML characters
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function (char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[char];
    });
}
function getAuthHeaders(extraHeaders = {}) {
    const token = localStorage.getItem("vcd_token");

    if (!token) {
        window.location.href = "login.html";
        throw new Error("Please login first.");
    }

    return {
        ...extraHeaders,
        Authorization: `Bearer ${token}`
    };
}


async function fetchWithAuth(url, options = {}) {
    let response;

    try {
        response = await fetch(url, options);
    } catch (error) {
        if (!navigator.onLine) {
            throw new Error("You are offline. Using cached data if available.");
        }

        throw new Error(
            "Unable to connect to the server. Please try again."
        );
    }

    if (response.status === 401) {
        localStorage.removeItem("vcd_token");
        localStorage.removeItem("vcd_user");

        window.location.replace("login.html");
        throw new Error("Session expired. Please log in again.");
    }

    return response;
}


/* =========================
   API ERROR HANDLER
========================= */

async function getApiErrorMessage(response, fallbackMessage) {

    let data = {};

    try {
        data = await response.json();
    } catch (error) {
        data = {};
    }


    if (data.message) {
        return data.message;
    }


    switch (response.status) {

        case 400:
            return "Invalid request. Please check your data.";

        case 404:
            return "Requested resource was not found.";

        case 409:
            return "This request conflicts with existing data.";

        case 500:
            return "Server error. Please try again later.";

        default:
            return fallbackMessage;
    }
}


/* =========================
   NETWORK ERROR HANDLER
========================= */

function getNetworkErrorMessage(error) {

    if (
        error instanceof TypeError ||
        error.message === "Failed to fetch"
    ) {

        return "Unable to connect to the server. Please try again.";
    }


    return (
        error.message ||
        "Something went wrong. Please try again."
    );
}
/* =========================
   ELEMENTS
========================= */

const addPatientBtn =
    document.getElementById("addPatientBtn");

const openPatientForm =
    document.getElementById("openPatientForm");

const closePatientForm =
    document.getElementById("closePatientForm");

const cancelPatientForm =
    document.getElementById("cancelPatientForm");

const patientFormSection =
    document.getElementById("patientFormSection");

const patientForm =
    document.getElementById("patientForm");

const formMessage =
    document.getElementById("formMessage");

const checkServerBtn =
    document.getElementById("checkServerBtn");

const connectionStatus =
    document.getElementById("connectionStatus");

const patientTableBody =
    document.getElementById("patientTableBody");

const patientSearch =
    document.getElementById("patientSearch");

const patientFormTitle =
    document.getElementById("patientFormTitle");

const patientSubmitBtn =
    document.getElementById("patientSubmitBtn");


/* =========================
   EDITING PATIENT ID
========================= */

let editingPatientId = null;


/* =========================
   OPEN PATIENT FORM
========================= */

function showPatientForm() {

    patientFormSection.classList.remove("hidden");

    patientFormSection.scrollIntoView({
        behavior: "smooth"
    });
}


/* =========================
   CLOSE PATIENT FORM
========================= */

function hidePatientForm() {

    patientFormSection.classList.add("hidden");

    patientForm.reset();

    editingPatientId = null;

    if (patientFormTitle) {
        patientFormTitle.textContent =
            "Add New Patient";
    }

    if (patientSubmitBtn) {
        patientSubmitBtn.textContent =
            "Save Patient";
    }

    formMessage.textContent = "";
}


/* =========================
   BUTTON EVENTS
========================= */

addPatientBtn.addEventListener(
    "click",
    showPatientForm
);

openPatientForm.addEventListener(
    "click",
    showPatientForm
);

closePatientForm.addEventListener(
    "click",
    hidePatientForm
);

cancelPatientForm.addEventListener(
    "click",
    hidePatientForm
);


/* =========================
   CHECK BACKEND
========================= */

async function checkServer() {

    connectionStatus.textContent =
        "Checking...";

    try {

        const response =
            await fetch(`${API_URL}/health`);

        if (!response.ok) {
            throw new Error("Server error");
        }

        const data =
            await response.json();

        console.log(
            "Backend response:",
            data
        );

        connectionStatus.textContent =
            "Online";

    } catch (error) {

        console.error(error);

        connectionStatus.textContent =
            "Offline";
    }
}


checkServerBtn.addEventListener(
    "click",
    checkServer
);


/* =========================
   CHECK INTERNET STATUS
========================= */

function updateConnectionStatus() {

    if (navigator.onLine) {

        connectionStatus.textContent =
            "Online";

    } else {

        connectionStatus.textContent =
            "Offline";
    }
}


window.addEventListener(
    "online",
    updateConnectionStatus
);

window.addEventListener(
    "offline",
    updateConnectionStatus
);

updateConnectionStatus();

/* =========================
   VALIDATE PATIENT DATA
========================= */

function validatePatientData(patientData) {

    /* =========================
       NAME
    ========================= */

    if (!patientData.name) {
        return "Patient name is required.";
    }

    if (patientData.name.length < 2) {
        return "Patient name must contain at least 2 characters.";
    }

    if (patientData.name.length > 50) {
        return "Patient name must not exceed 50 characters.";
    }

    if (!/^[A-Za-z\s.'-]+$/.test(patientData.name)) {
        return "Patient name can contain only letters and spaces.";
    }


    /* =========================
       AGE
    ========================= */

    if (!Number.isInteger(patientData.age)) {
        return "Age must be a whole number.";
    }

    if (patientData.age < 0 || patientData.age > 120) {
        return "Age must be between 0 and 120.";
    }


    /* =========================
       GENDER
    ========================= */

    if (!patientData.gender) {
        return "Please select a gender.";
    }


    /* =========================
       PHONE
    ========================= */

    if (patientData.phone) {

        if (!/^\d{10}$/.test(patientData.phone)) {
            return "Phone number must contain exactly 10 digits.";
        }
    }


    /* =========================
       EMERGENCY CONTACT
    ========================= */

    if (patientData.emergencyContact) {

        if (!/^\d{10}$/.test(patientData.emergencyContact)) {
            return "Emergency contact must contain exactly 10 digits.";
        }
    }


    return null;
}
/* =========================
   SAVE / UPDATE PATIENT
========================= */

patientForm.addEventListener(
    "submit",
    async function (event) {

        event.preventDefault();
        if (patientSubmitBtn.disabled) {
            return;
        }


        const patientData = {

            name:
                document
                    .getElementById("name")
                    .value
                    .trim(),

            age:
                Number(
                    document
                        .getElementById("age")
                        .value
                ),

            gender:
                document
                    .getElementById("gender")
                    .value,

            phone:
                document
                    .getElementById("phone")
                    .value
                    .trim(),

            address:
                document
                    .getElementById("address")
                    .value
                    .trim(),

            bloodGroup:
                document
                    .getElementById("bloodGroup")
                    .value,

            emergencyContact:
                document
                    .getElementById("emergencyContact")
                    .value
                    .trim()
        };
        /* =========================
VALIDATE PATIENT DATA
========================= */

        const validationError =
            validatePatientData(patientData);

        if (validationError) {

            formMessage.textContent =
                validationError;

            return;
        }
        patientSubmitBtn.disabled = true;

        patientSubmitBtn.textContent = editingPatientId
            ? "Updating..."
            : "Saving...";
        const wasEditingPatient = Boolean(editingPatientId);

        formMessage.textContent =
            wasEditingPatient
                ? "Updating patient..."
                : "Saving patient...";


        try {

            /* =========================
               UPDATE EXISTING PATIENT
            ========================= */


            if (editingPatientId) {
                try {
                    const response = await fetchWithAuth(
                        `${API_URL}/patients/${encodeURIComponent(editingPatientId)}`,
                        {
                            method: "PUT",
                            headers: getAuthHeaders({
                                "Content-Type": "application/json"
                            }),
                            body: JSON.stringify(patientData)
                        }
                    );

                    const data = await response.json().catch(() => ({}));

                    if (!response.ok) {
                        throw new Error(
                            data.message || "Unable to update patient."
                        );
                    }

                    // Cache the authoritative server record.
                    const updatedPatient = data.patient || {
                        ...patientData,
                        _id: editingPatientId
                    };

                    await VCDDatabase.put("patients", {
                        ...updatedPatient,
                        pendingUpdate: false
                    });

                    formMessage.textContent = "Patient updated successfully.";
                } catch (error) {
                    const isConnectionError =
                        !navigator.onLine ||
                        error instanceof TypeError ||
                        error.message === "Failed to fetch" ||
                        error.message ===
                        "You are offline. Using cached data if available." ||
                        error.message ===
                        "Unable to connect to the server. Please make sure the backend is running." ||
                        error.message ===
                        "Unable to connect to the server. Please try again.";

                    if (!isConnectionError) {
                        throw error;
                    }

                    // Update the existing cached record without changing its _id.
                    const cachedPatient = await VCDDatabase.get(
                        "patients",
                        editingPatientId
                    );

                    if (!cachedPatient) {
                        throw new Error(
                            "Patient is not cached. Connect to the server before editing."
                        );
                    }

                    await VCDDatabase.put("patients", {
                        ...cachedPatient,
                        ...patientData,
                        _id: cachedPatient._id,
                        patientId: cachedPatient.patientId,
                        pendingUpdate: true,
                        updatedAt: new Date().toISOString()
                    });

                    formMessage.textContent =
                        "Patient updated on this device. Waiting to synchronize.";
                }
            }

            /* =========================
               CREATE NEW PATIENT
            ========================= */


            else {
                let response;

                try {
                    response = await fetchWithAuth(
                        `${API_URL}/patients`,
                        {
                            method: "POST",
                            headers: getAuthHeaders({
                                "Content-Type": "application/json"
                            }),
                            body: JSON.stringify(patientData)
                        }
                    );

} catch (networkError) {
    const isConnectionError =
        !navigator.onLine ||
        networkError instanceof TypeError ||
        networkError.message === "Failed to fetch" ||
        networkError.message ===
            "You are offline. Using cached data if available." ||
        networkError.message ===
            "Unable to connect to the server. Please make sure the backend is running." ||
        networkError.message ===
            "Unable to connect to the server. Please try again.";

    if (!isConnectionError) {
        throw networkError;
    }

    // Create a local-only patient record
    const localId = `local-${crypto.randomUUID()}`;

    const localPatient = {
        _id: localId,
        ...patientData,
        patientId: `PENDING-${Date.now()}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        pendingSync: true
    };

    await VCDDatabase.put("patients", localPatient);

    formMessage.textContent =
        "Patient saved on this device. Pending synchronization.";

    patientForm.reset();
    await loadPatients();

    return;
}

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(
                        data.message || "Unable to create patient."
                    );
                }

                formMessage.textContent =
                    `Patient saved successfully. Patient ID: ${data.patient.patientId}`;
            }



            /* =========================
               RESET FORM
            ========================= */

            patientForm.reset();

            editingPatientId = null;


            if (patientFormTitle) {

                patientFormTitle.textContent =
                    "Add New Patient";
            }


            if (patientSubmitBtn) {

                patientSubmitBtn.textContent =
                    "Save Patient";
            }


            // RELOAD PATIENTS
            await loadPatients();

            // Close the form after a successful patient update
            if (wasEditingPatient) {
                hidePatientForm();

                alert("Patient updated successfully.");
            }


        } catch (error) {

            console.error(
                "Save/update patient error:",
                error
            );


            if (
                error instanceof TypeError ||
                error.message === "Failed to fetch"
            ) {

                formMessage.textContent =
                    "Unable to connect to server. Please make sure the backend is running.";

            } else {

                formMessage.textContent =
                    error.message ||
                    "Something went wrong. Please try again.";

            }
        }
        finally {

            patientSubmitBtn.disabled = false;

            patientSubmitBtn.textContent = editingPatientId
                ? "Update Patient"
                : "Save Patient";

        }

    }
);
/* =========================
   UPDATE TOTAL PATIENTS
========================= */

function updateTotalPatientsCount(patients) {

    const totalPatientsElement =
        document.getElementById("totalPatients");


    if (!totalPatientsElement) {

        console.error(
            "Total Patients element not found."
        );

        return;
    }


    const total =
        Array.isArray(patients)
            ? patients.length
            : 0;


    totalPatientsElement.textContent =
        total;
}
/* =========================
   UPDATE TODAY'S NEW PATIENTS COUNT
========================= */


async function updateTodaysPatientsCount() {
    const element = document.getElementById("newPatients");

    if (!element) {
        console.error("New Patients element not found.");
        return;
    }

    try {
        const response = await fetchWithAuth(
            `${API_URL}/patients/today`,
            { headers: getAuthHeaders() }
        );

        if (!response.ok) {
            throw new Error(
                await getApiErrorMessage(
                    response,
                    "Unable to load today's new patients."
                )
            );
        }

        const data = await response.json();

        if (!Number.isInteger(data.count)) {
            throw new Error("Invalid new-patient count.");
        }

        element.textContent = data.count;
    } catch (error) {
        console.error("Load today's new patients error:", error);

        if (
            !localStorage.getItem("vcd_token") ||
            error.message === "Session expired. Please log in again."
        ) {
            return;
        }

        try {
            const patients = await VCDDatabase.getAll("patients");
            const today = getLocalDateKey(new Date());

            const count = patients.filter(
                patient => getLocalDateKey(patient.createdAt) === today
            ).length;

            element.textContent = count;
            element.title = "Count from locally cached patients; may be incomplete.";
        } catch (cacheError) {
            console.error("Could not read cached patients:", cacheError);
            element.textContent = "—";
        }
    }
}

/* =========================
   UPDATE TODAY'S VISITS COUNT
========================= */


function getLocalDateKey(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

async function updateTodaysVisitsCount() {
    const element = document.getElementById("todayVisits");

    if (!element) {
        console.error("Today's Visits element not found.");
        return;
    }

    try {
        const response = await fetchWithAuth(
            `${API_URL}/visits/today`,
            { headers: getAuthHeaders() }
        );

        if (!response.ok) {
            throw new Error(
                await getApiErrorMessage(
                    response,
                    "Unable to load today's visits."
                )
            );
        }

        const data = await response.json();

        if (!Number.isInteger(data.count)) {
            throw new Error("Invalid today's visit count.");
        }

        element.textContent = data.count;
    } catch (error) {
        console.error("Load today's visits error:", error);

        if (
            !localStorage.getItem("vcd_token") ||
            error.message === "Session expired. Please log in again."
        ) {
            return;
        }

        try {
            const visits = await VCDDatabase.getAll("visits");
            const today = getLocalDateKey(new Date());

            const count = visits.filter(
                visit => getLocalDateKey(visit.visitDate) === today
            ).length;

            element.textContent = count;
            element.title = "Count from locally cached visits; may be incomplete.";
        } catch (cacheError) {
            console.error("Could not read cached visits:", cacheError);
            element.textContent = "—";
        }
    }
}

/* =========================
   LOAD PATIENTS
========================= */



async function loadPatients() {
    try {
        const response = await fetchWithAuth(
            `${API_URL}/patients`,
            { headers: getAuthHeaders() }
        );

        if (!response.ok) {
            throw new Error(
                await getApiErrorMessage(
                    response,
                    "Unable to load patients."
                )
            );
        }

        const patients = await response.json();

        if (!Array.isArray(patients)) {
            throw new Error("Invalid patient data received.");
        }

        try {
            await VCDDatabase.putMany("patients", patients);
        } catch (cacheError) {
            console.error("Patient caching failed:", cacheError);
        }

        displayPatients(patients);
        updateTotalPatientsCount(patients);

        console.log("Patients loaded:", patients);
    } catch (error) {
        console.error("Load patients error:", error);

        if (
            !localStorage.getItem("vcd_token") ||
            error.message === "Session expired. Please log in again."
        ) {
            patientTableBody.innerHTML = `
                <tr><td colspan="6">Please log in again.</td></tr>
            `;
            return;
        }

        try {
            const cachedPatients =
                await VCDDatabase.getAll("patients");
const visiblePatients = cachedPatients.filter(
    patient => patient.pendingDelete !== true
);
            if (visiblePatients.length > 0) {
                displayPatients(visiblePatients);
updateTotalPatientsCount(visiblePatients);

                patientTableBody.insertAdjacentHTML(
                    "afterbegin",
                    `<tr class="offline-status-row">
                        <td colspan="6">
                            Offline mode: showing cached patient records.
                        </td>
                    </tr>`
                );
                return;
            }

            patientTableBody.innerHTML = `
                <tr>
                    <td colspan="6">
                        No cached patients are available.
                        Reconnect to load patient records.
                    </td>
                </tr>
            `;
        } catch (cacheError) {
            console.error("Could not read cached patients:", cacheError);

            patientTableBody.innerHTML = `
                <tr>
                    <td colspan="6">
                        Patient records could not be loaded.
                    </td>
                </tr>
            `;
        }
    }
}

async function syncPendingPatients() {
    if (!navigator.onLine) return;

    if (!localStorage.getItem("vcd_token")) return;

    let cachedPatients;

    try {
        cachedPatients = await VCDDatabase.getAll("patients");
    } catch (error) {
        console.error("Unable to read cached patients:", error);
        return;
    }

    // Include both newly created and edited patients.
   const pendingPatients = cachedPatients.filter(
    patient =>
        patient.pendingDelete === true ||
        patient.pendingSync === true ||
        patient.pendingUpdate === true
);
    for (const patient of pendingPatients) {
        if (!navigator.onLine) break;

        try {
            // Synchronize patients marked for deletion first.
if (patient.pendingDelete === true) {
    const response = await fetchWithAuth(
        `${API_URL}/patients/${encodeURIComponent(patient._id)}`,
        {
            method: "DELETE",
            headers: getAuthHeaders()
        }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        console.error(
            "Patient deletion synchronization failed:",
            data.message || response.statusText
        );
        continue;
    }

    await VCDDatabase.remove("patients", patient._id);

    console.log(
        "Patient deletion synchronized:",
        patient.patientId || patient._id
    );

    continue;
}
            const isNewPatient = patient.pendingSync === true;

            const patientData = {
                name: patient.name,
                age: patient.age,
                gender: patient.gender,
                phone: patient.phone || "",
                address: patient.address || "",
                bloodGroup: patient.bloodGroup || "",
                emergencyContact: patient.emergencyContact || ""
            };

            const url = isNewPatient
                ? `${API_URL}/patients`
                : `${API_URL}/patients/${encodeURIComponent(patient._id)}`;

            const response = await fetchWithAuth(url, {
                method: isNewPatient ? "POST" : "PUT",
                headers: getAuthHeaders({
                    "Content-Type": "application/json"
                }),
                body: JSON.stringify(patientData)
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                console.error(
                    `Patient ${patient._id} sync failed:`,
                    data.message || response.statusText
                );
                continue;
            }

            // Support either { patient: {...} } or a direct patient response.
            const serverPatient = data.patient || data;

            if (!serverPatient._id) {
                console.error(
                    "The server response has no patient _id. " +
                    "Keeping the local record pending."
                );
                continue;
            }

            // Save the server's authoritative record first.
            await VCDDatabase.put("patients", {
                ...serverPatient,
                pendingSync: false,
                pendingUpdate: false
            });
            // Link locally saved visits to the real MongoDB patient ID.
            if (isNewPatient) {
                const localVisits = await VCDDatabase.getAll("visits");

                for (const visit of localVisits) {
                    const linkedPatientId =
                        visit.patientId?._id ??
                        visit.patientId?.id ??
                        visit.patientId;

                    if (String(linkedPatientId) === String(patient._id)) {
                        await VCDDatabase.put("visits", {
                            ...visit,
                            patientId: serverPatient._id
                        });
                    }
                }
            }
            // For new patients, remove their temporary local record.
            if (
                isNewPatient &&
                String(patient._id) !== String(serverPatient._id)
            ) {
                await VCDDatabase.remove("patients", patient._id);
            }

            console.log(
                isNewPatient
                    ? "New patient synchronized:"
                    : "Patient update synchronized:",
                serverPatient.patientId || serverPatient._id
            );

        } catch (error) {
            console.error(
                `Synchronization failed for ${patient._id}:`,
                error
            );

            // Keep pending flags so the record can be retried.
            if (!navigator.onLine) break;
        }
    }

    if (navigator.onLine) {
        await loadPatients();

        if (window.VCDSync) {
            await window.VCDSync.syncPendingVisits();
        }
    }
}
window.syncPendingPatients = syncPendingPatients;


/* =========================
   DISPLAY PATIENTS
========================= */


function displayPatients(patients) {

    if (!patients || patients.length === 0) {
        patientTableBody.innerHTML = `
            <tr>
                <td colspan="6">
                    No patients found.
                </td>
            </tr>
        `;
        return;
    }

    patientTableBody.innerHTML = patients.map(patient => {

        const patientId = escapeHTML(String(patient.patientId || "-"));
        const name = escapeHTML(String(patient.name || "-"));
        const age = escapeHTML(String(patient.age ?? "-"));
        const gender = escapeHTML(String(patient.gender || "-"));
        const phone = escapeHTML(String(patient.phone || "-"));

        // Validate the ID before using it in button actions.
        const id = String(patient._id || "");

        const safeId = /^[a-zA-Z0-9_-]+$/.test(id)
            ? id
            : "";

        if (!safeId) {
            console.warn("Invalid patient ID:", id);
        }

        const encodedId = encodeURIComponent(safeId);

        return `
            <tr>
                <td>${patientId}</td>
                <td>${name}</td>
                <td>${age}</td>
                <td>${gender}</td>
                <td>${phone}</td>

                <td>
                    <button
                        class="view-btn"
                        onclick="viewPatient('${encodedId}')"
                        ${!safeId ? "disabled" : ""}
                    >
                        View
                    </button>

                    <button
                        class="edit-patient-btn"
                        onclick="editPatient('${encodedId}')"
                        ${!safeId ? "disabled" : ""}
                    >
                        Edit
                    </button>

                    <button
                        class="delete-patient-btn"
                        onclick="deletePatient('${encodedId}')"
                        ${!safeId ? "disabled" : ""}
                    >
                        Delete
                    </button>
                </td>
            </tr>
        `;

    }).join("");
}



/* =========================
   EDIT PATIENT
========================= */



async function editPatient(patientId) {
    try {
        // Decode the ID received from the Edit button.
        patientId = decodeURIComponent(patientId);

        formMessage.textContent = "Loading patient...";
        showPatientForm();

        let patient;

        try {
            const response = await fetchWithAuth(
                `${API_URL}/patients/${encodeURIComponent(patientId)}`,
                {
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to load patient."
                );
            }

            // Support both direct and wrapped patient responses.
            patient = data.patient || data;

            await VCDDatabase.put("patients", patient);

        } catch (serverError) {

            if (
                serverError.message ===
                "Session expired. Please log in again."
            ) {
                throw serverError;
            }

            // Load cached patient when server is unavailable.
            patient = await VCDDatabase.get("patients", patientId);

            if (!patient) {
                throw new Error(
                    "This patient is not cached. Connect to the server and try again."
                );
            }

            formMessage.textContent =
                "Offline mode: editing cached patient.";
        }

        // Fill patient details.
        document.getElementById("name").value =
            patient.name || "";

        document.getElementById("age").value =
            patient.age ?? "";

        document.getElementById("gender").value =
            patient.gender || "";

        document.getElementById("phone").value =
            patient.phone || "";

        document.getElementById("address").value =
            patient.address || "";

        document.getElementById("bloodGroup").value =
            patient.bloodGroup || "";

        document.getElementById("emergencyContact").value =
            patient.emergencyContact || "";

        editingPatientId = patientId;

        if (patientFormTitle) {
            patientFormTitle.textContent = "Edit Patient";
        }

        if (patientSubmitBtn) {
            patientSubmitBtn.textContent = "Update Patient";
        }

        if (navigator.onLine) {
            formMessage.textContent = "Editing patient...";
        }

    } catch (error) {
        console.error("Edit patient error:", error);

        formMessage.textContent =
            error.message || "Unable to load patient.";
    }
}



/* =========================
   DELETE PATIENT
========================= */



async function deletePatient(patientId) {
    patientId = decodeURIComponent(patientId);

    const confirmed = confirm(
        "Are you sure you want to delete this patient?"
    );

    if (!confirmed) return;

    try {
        // Offline deletion.
        if (!navigator.onLine) {
            const patient = await VCDDatabase.get(
                "patients",
                patientId
            );

            if (!patient) {
                throw new Error("Patient not found in local storage.");
            }

            const visits = await VCDDatabase.getAll("visits");

            const hasVisits = visits.some(visit => {
                const linkedPatientId =
                    visit.patientId?._id ??
                    visit.patientId?.id ??
                    visit.patientId;

                return String(linkedPatientId) === String(patientId);
            });

            if (hasVisits) {
                alert(
                    "This patient has visit records and cannot be deleted."
                );
                return;
            }

            // A newly created patient does not exist on the server.
            if (patient.pendingSync === true) {
                await VCDDatabase.remove("patients", patientId);
            } else {
                // Keep a deletion record for synchronization.
                await VCDDatabase.put("patients", {
                    ...patient,
                    pendingSync: false,
                    pendingUpdate: false,
                    pendingDelete: true
                });
            }

            alert(
                "Patient deletion saved on this device. Waiting for synchronization."
            );

            await loadPatients();
            return;
        }

        // Existing online deletion.
        const response = await fetchWithAuth(
            `${API_URL}/patients/${encodeURIComponent(patientId)}`,
            {
                method: "DELETE",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.message || "Unable to delete patient."
            );
        }

        await VCDDatabase.remove("patients", patientId);

        alert("Patient deleted successfully.");

        await loadPatients();

    } catch (error) {
        console.error("Delete patient error:", error);
        alert(error.message || "Unable to delete patient.");
    }
}



/* =========================
   SEARCH PATIENTS
========================= */


let searchTimeout = null;

patientSearch.addEventListener("input", function () {
    const searchText = this.value.toLowerCase().trim();

    clearTimeout(searchTimeout);

    searchTimeout = setTimeout(async function () {
        try {
            let patients;

            try {
                const response = await fetchWithAuth(
                    `${API_URL}/patients`,
                    { headers: getAuthHeaders() }
                );

                if (!response.ok) {
                    throw new Error(
                        await getApiErrorMessage(
                            response,
                            "Unable to load patients."
                        )
                    );
                }

                patients = await response.json();

                if (!Array.isArray(patients)) {
                    throw new Error("Invalid patient data received.");
                }

                try {
                    await VCDDatabase.putMany("patients", patients);
                } catch (cacheError) {
                    console.warn("Patient cache update failed.", cacheError);
                }
            } catch (networkError) {
                if (
                    !localStorage.getItem("vcd_token") ||
                    networkError.message ===
                    "Session expired. Please log in again."
                ) {
                    return;
                }

                patients = await VCDDatabase.getAll("patients");

                if (patients.length === 0) {
                    throw new Error("No cached patients are available.");
                }
            }

            const filteredPatients = patients.filter(patient =>
                (patient.name || "").toLowerCase().includes(searchText) ||
                (patient.patientId || "").toLowerCase().includes(searchText) ||
                (patient.phone || "").toLowerCase().includes(searchText)
            );

            displayPatients(filteredPatients);

        } catch (error) {
            console.warn("Patient search unavailable:", error);

            patientTableBody.innerHTML = `
                <tr>
                    <td colspan="6">
                        Unable to search patients. Reconnect or load
                        patient records online first.
                    </td>
                </tr>
            `;
        }
    }, 300);
});


/* =========================
   VIEW PATIENT
========================= */
/* =========================
   LOAD RECENT VISITS
========================= */



async function loadRecentVisits() {
    const tableBody = document.getElementById("recentVisitsTableBody");

    if (!tableBody) return;

    tableBody.innerHTML = `
        <tr><td colspan="5">Loading visits...</td></tr>
    `;

    function renderVisits(visits, patients, offline = false) {
        const patientMap = new Map(
            patients.map(patient => [String(patient._id), patient])
        );

        const rows = visits.map(visit => {
            const patientId =
                visit.patientId?._id ??
                visit.patientId?.id ??
                visit.patientId;

            const patient =
                visit.patientId?.name
                    ? visit.patientId
                    : patientMap.get(String(patientId));

            return {
                ...visit,
                patientMongoId: patient?._id || patientId,
                displayPatientId: patient?.patientId || "-",
                patientName: patient?.name || "-"
            };
        });

        rows.sort((a, b) =>
            new Date(b.visitDate || 0) - new Date(a.visitDate || 0)
        );

        if (rows.length === 0) {
            tableBody.innerHTML = `
                <tr><td colspan="5">No visit records yet.</td></tr>
            `;
            return;
        }

        tableBody.innerHTML = rows.map(visit => {
            const date = visit.visitDate
                ? new Date(visit.visitDate).toLocaleDateString("en-IN")
                : "-";

            return `
                <tr>
                    <td>${escapeHTML(String(visit.displayPatientId))}</td>
                    <td>${escapeHTML(String(visit.patientName))}</td>
                    <td>${escapeHTML(date)}</td>
                    <td>${escapeHTML(String(visit.diagnosis || "-"))}</td>
                    <td>
                        ${visit.patientMongoId
                    ? `<button class="view-btn"
                                    onclick="viewPatient('${encodeURIComponent(String(visit.patientMongoId))}')">
                                    View Patient
                                   </button>`
                    : "-"
                }
                    </td>
                </tr>
            `;
        }).join("");

        if (offline) {
            tableBody.insertAdjacentHTML(
                "afterbegin",
                `<tr class="offline-status-row">
                    <td colspan="5">
                        Offline mode: showing cached visit records.
                    </td>
                </tr>`
            );
        }
    }

    try {
        const response = await fetchWithAuth(
            `${API_URL}/visits`,
            { headers: getAuthHeaders() }
        );

        if (!response.ok) {
            throw new Error(
                await getApiErrorMessage(
                    response,
                    "Unable to load recent visits."
                )
            );
        }

        const serverVisits = await response.json();

        if (!Array.isArray(serverVisits)) {
            throw new Error("Invalid visits data received.");
        }

        // Cache server visits.
        const validVisits = serverVisits.filter(visit => visit && visit._id);

        if (validVisits.length > 0) {
            await VCDDatabase.putMany("visits", validVisits);
        }

        const cachedPatients = await VCDDatabase.getAll("patients");

        renderVisits(serverVisits, cachedPatients);

        console.log("Recent visits loaded:", serverVisits);

    } catch (error) {
        console.warn("Loading visits from local database:", error);

        try {
            const [cachedPatients, cachedVisits] = await Promise.all([
                VCDDatabase.getAll("patients"),
                VCDDatabase.getAll("visits")
            ]);

            renderVisits(cachedVisits, cachedPatients, true);

        } catch (cacheError) {
            console.error("Recent visits cache error:", cacheError);

            tableBody.innerHTML = `
                <tr>
                    <td colspan="5">Unable to load visit records.</td>
                </tr>
            `;
        }
    }
}



/* =========================
   VIEW PATIENT
========================= */


function viewPatient(id) {

    const patientId = decodeURIComponent(id);

    window.location.href =
        `patient-details.html?id=${encodeURIComponent(patientId)}`;
}


/* =========================
   INITIAL LOAD
========================= */


/* =========================
   INITIAL LOAD
========================= */

document.addEventListener("DOMContentLoaded", async () => {

    // Load dashboard data
    await loadPatients();
    if (navigator.onLine) {
        await syncPendingPatients();
    }

    updateTodaysVisitsCount();

    updateTodaysPatientsCount();

   await loadRecentVisits();


    // Check whether a patient needs to be edited
    const urlParams = new URLSearchParams(
        window.location.search
    );

    const editPatientId = urlParams.get("editPatient");



    // Open the existing edit form for that patient
    if (editPatientId) {

        await editPatient(editPatientId);

        // Remove the edit parameter from the URL
        // while keeping the current page and section
        window.history.replaceState(
            {},
            document.title,
            window.location.pathname + window.location.hash
        );

    }

    // Load verified OCR data into the existing patient form.
    const ocrDraft = sessionStorage.getItem("vcd_ocr_patient_draft");

    if (ocrDraft) {
        try {
            const data = JSON.parse(ocrDraft);

            showPatientForm();

            document.getElementById("name").value = data.name || "";
            document.getElementById("age").value = data.age || "";
            document.getElementById("gender").value = data.gender || "";
            document.getElementById("phone").value = data.phone || "";
            document.getElementById("address").value = data.address || "";
            document.getElementById("bloodGroup").value =
                data.bloodGroup || "";
            document.getElementById("emergencyContact").value =
                data.emergencyContact || "";

            formMessage.textContent =
                "OCR information loaded. Verify all fields before saving.";

            sessionStorage.removeItem("vcd_ocr_patient_draft");

        } catch (error) {
            console.error("Unable to load OCR patient data:", error);
            sessionStorage.removeItem("vcd_ocr_patient_draft");
        }
    }
});

/* =========================
   LOGOUT
========================= */

const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
        localStorage.removeItem("vcd_token");
        localStorage.removeItem("vcd_user");

        window.location.replace("login.html");
    });
}
