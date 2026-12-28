
const VCDDatabase = (() => {
    const DB_NAME = "VillageClinicDB";
    // const DB_VERSION = 1;
const DB_VERSION = 3;
    let dbPromise;

    function open() {
        if (dbPromise) return dbPromise;

        dbPromise = new Promise((resolve, reject) => {
            if (!("indexedDB" in window)) {
                reject(new Error("IndexedDB is not supported."));
                return;
            }

            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onupgradeneeded = () => {
                const db = request.result;

                if (!db.objectStoreNames.contains("patients")) {
                    db.createObjectStore("patients", {
                        keyPath: "_id"
                    });
                }

                if (!db.objectStoreNames.contains("visits")) {
                    const visits = db.createObjectStore("visits", {
                        keyPath: "_id"
                    });

                    visits.createIndex("patientId", "patientId", {
                        unique: false
                    });
                }
            };

            request.onsuccess = () => {
                const db = request.result;

                db.onversionchange = () => {
                    db.close();
                    dbPromise = null;
                };

                resolve(db);
            };

            request.onerror = () => {
                dbPromise = null;
                reject(
                    request.error ||
                    new Error("Could not open local database.")
                );
            };

            request.onblocked = () => {
                console.warn(
                    "Database upgrade blocked. Close other tabs using this application."
                );
            };
        });

        return dbPromise;
    }

    function runTransaction(storeNames, mode, operation) {
        return open().then((db) => new Promise((resolve, reject) => {
            let transaction;
            let result;
            let operationError = null;

            try {
                transaction = db.transaction(storeNames, mode);

                transaction.oncomplete = () => {
                    if (operationError) {
                        reject(operationError);
                    } else {
                        resolve(result);
                    }
                };

                transaction.onerror = () => {
                    operationError =
                        operationError ||
                        transaction.error ||
                        new Error("Database transaction failed.");
                };

                transaction.onabort = () => {
                    reject(
                        operationError ||
                        transaction.error ||
                        new Error("Database transaction was aborted.")
                    );
                };

                result = operation(transaction, (error) => {
                    operationError =
                        error ||
                        new Error("Database operation failed.");

                    try {
                        transaction.abort();
                    } catch (_) {
                        // Transaction may already be inactive.
                    }
                });
            } catch (error) {
                try {
                    transaction?.abort();
                } catch (_) {
                    // Transaction may already be inactive.
                }

                reject(error);
            }
        }));
    }

    function getAll(storeName) {
        return runTransaction(storeName, "readonly", (tx, fail) => {
            const request = tx.objectStore(storeName).getAll();

            return new Promise((resolve, reject) => {
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => {
                    fail(request.error);
                    reject(request.error);
                };
            });
        });
    }

    function get(storeName, id) {
        return runTransaction(storeName, "readonly", (tx, fail) => {
            const request = tx.objectStore(storeName).get(id);

            return new Promise((resolve, reject) => {
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => {
                    fail(request.error);
                    reject(request.error);
                };
            });
        });
    }

    function put(storeName, record) {
        if (!record || !record._id) {
            return Promise.reject(
                new Error("Record must contain an _id.")
            );
        }

        return runTransaction(storeName, "readwrite", (tx, fail) => {
            const request = tx.objectStore(storeName).put(record);

            return new Promise((resolve, reject) => {
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => {
                    fail(request.error);
                    reject(request.error);
                };
            });
        });
    }


function putMany(storeName, records) {
    if (!Array.isArray(records)) {
        return Promise.reject(
            new Error("Records must be an array.")
        );
    }

    if (records.some(record => !record || !record._id)) {
        return Promise.reject(
            new Error("Every record must contain an _id.")
        );
    }

    return runTransaction(storeName, "readwrite", (tx, fail) => {
        const store = tx.objectStore(storeName);
        const savedIds = [];

        for (const record of records) {
            const request = store.put(record);

            request.onsuccess = () => {
                savedIds.push(request.result);
            };

            request.onerror = () => fail(request.error);
        }

        // The outer transaction promise resolves after all writes commit.
        return savedIds;
    });
}


    function remove(storeName, id) {
        return runTransaction(storeName, "readwrite", (tx, fail) => {
            const request = tx.objectStore(storeName).delete(id);

            return new Promise((resolve, reject) => {
                request.onsuccess = () => resolve();
                request.onerror = () => {
                    fail(request.error);
                    reject(request.error);
                };
            });
        });
    }

    async function getVisitsForPatient(patientId) {
        const visits = await getAll("visits");

        return visits.filter((visit) => {
            const id =
                visit.patientId?._id ??
                visit.patientId?.id ??
                visit.patientId;

            return id != null && String(id) === String(patientId);
        });
    }

    return {
        open,
        get,
        getAll,
        put,
        putMany,
        remove,
        getVisitsForPatient
    };
})();
