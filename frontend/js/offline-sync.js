
/* =====================================
   VCD SHARED OFFLINE SYNCHRONIZATION
===================================== */

(() => {
    const API_URL = "http://localhost:5000/api";

    let visitSyncPromise = null;

    async function syncPendingVisits() {

        // Prevent simultaneous synchronization.
        if (visitSyncPromise) {
            return visitSyncPromise;
        }

        if (
            !navigator.onLine ||
            !localStorage.getItem("vcd_token")
        ) {
            return;
        }

        visitSyncPromise = (async () => {

            const visits = await VCDDatabase.getAll("visits");

          const pendingVisits = visits.filter(
    visit =>
        visit.pendingSync === true ||
        visit.pendingUpdate === true
);

            console.log(
                "Pending visits found:",
                pendingVisits.length
            );

            for (const visit of pendingVisits) {

                if (!navigator.onLine) break;

                if (
                    !visit.patientId ||
                    String(visit.patientId).startsWith("local-")
                ) {
                    console.warn(
                        "Visit waiting for patient synchronization:",
                        visit._id
                    );
                    continue;
                }

                const token = localStorage.getItem("vcd_token");

                const visitData = {
                    patientId: visit.patientId,
                    visitDate: visit.visitDate,
                    symptoms: visit.symptoms || "",
                    bloodPressure: visit.bloodPressure || "",
                    temperature: visit.temperature ?? null,
                    weight: visit.weight ?? null,
                    diagnosis: visit.diagnosis || "",
                    doctorNotes: visit.doctorNotes || "",
                    prescription: visit.prescription || "",
                    followUpDate: visit.followUpDate || null
                };

                try {

                  const isUpdating = visit.pendingUpdate === true;

const response = await fetch(
    isUpdating
        ? `${API_URL}/visits/${encodeURIComponent(visit._id)}`
        : `${API_URL}/visits`,
    {
        method: isUpdating ? "PUT" : "POST",
                            headers: {
                                "Content-Type": "application/json",
                                Authorization: `Bearer ${token}`
                            },
                            body: JSON.stringify(visitData)
                        }
                    );

                    if (response.status === 401) {
                        localStorage.removeItem("vcd_token");
                        localStorage.removeItem("vcd_user");

                        window.location.replace("login.html");
                        return;
                    }

                    const data = await response.json().catch(() => ({}));

                    if (!response.ok) {
                        console.error(
                            "Visit synchronization failed:",
                            data.message || response.statusText
                        );
                        continue;
                    }

                    const savedVisit = data.visit || data;

                    if (!savedVisit._id) {
                        console.error(
                            "Server returned no visit ID. Keeping visit pending."
                        );
                        continue;
                    }

                    // Save server-confirmed visit.
                   await VCDDatabase.put("visits", {
    ...savedVisit,
    pendingSync: false,
    pendingUpdate: false
});

                    // Remove temporary local record.
                    if (String(visit._id) !== String(savedVisit._id)) {
                        await VCDDatabase.remove("visits", visit._id);
                    }

                    console.log(
                        "Visit synchronized successfully:",
                        savedVisit._id
                    );

                } catch (error) {

                    console.error(
                        "Visit synchronization error:",
                        error
                    );

                    if (!navigator.onLine) break;
                }
            }

        })();

        try {
            await visitSyncPromise;
        } finally {
            visitSyncPromise = null;
        }
    }

    // Make synchronization available to both pages.
    window.VCDSync = {
        syncPendingVisits
    };

    // Automatically synchronize when connection returns.
    window.addEventListener("online", async () => {

        console.log(
            "Connection restored. Starting synchronization..."
        );

        // Dashboard: synchronize patients first.
        if (typeof window.syncPendingPatients === "function") {
            await window.syncPendingPatients();
        } else {
            // Patient details page: synchronize visits.
            await syncPendingVisits();
        }
    });

})();
