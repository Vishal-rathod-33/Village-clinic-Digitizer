# 🏥 Village Clinic Digitizer
### Offline-First Digital OPD Management System

A web-based clinic management application designed to digitize patient registration, patient records, and outpatient department (OPD) visit management for small and rural healthcare centres.

The application follows an **offline-first approach**, allowing supported operations to continue when internet connectivity is unavailable and synchronizing pending changes when the connection is restored.

---

## 📌 Project Overview

Many small clinics and rural healthcare centres still depend on paper-based registers to maintain patient information and consultation records.

Managing these records manually can make searching, updating, and maintaining patient history difficult.

**Village Clinic Digitizer** aims to simplify clinic record management through a digital platform that provides patient management, visit tracking, local data storage, and synchronization.

## 🎯 Objectives

- Digitize patient registration and record management.
- Maintain organized patient visit history.
- Support selected operations without internet connectivity.
- Store offline data using IndexedDB.
- Synchronize pending changes with the backend when connectivity returns.
- Explore medical document digitization using OCR and PDF processing.

## ✨ Key Features

### 1. Dashboard
- Displays total patient information.
- Shows today's visit statistics.
- Provides an overview of clinic activities.

### 2. Patient Management
- Register new patients.
- View patient details.
- Search patient records.
- Update patient information.
- Apply deletion restrictions when visit records are associated with a patient.

### 3. Visit Management
- Create and manage patient visit records.
- Maintain symptoms and diagnosis details.
- Store prescription and relevant measurements.
- Link visit records with patient information.

### 4. Offline-First Functionality
- Store supported patient and visit operations locally.
- Use IndexedDB for browser-based data storage.
- Support offline record creation and editing.
- Synchronize pending changes when internet connectivity returns.

### 5. Document Processing
- Explore OCR functionality using Tesseract.js.
- Explore PDF text extraction using PDF.js.
- Support the digitization workflow for medical documents.

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Web page structure |
| CSS3 | Styling and responsive interface |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | Backend API development |
| MongoDB Atlas | Central database |
| Mongoose | MongoDB object modeling |
| IndexedDB | Local browser data storage |
| Service Worker | Resource caching for offline access |
| Tesseract.js | OCR and image text recognition |
| PDF.js | PDF document processing |
| Postman | API testing |

---

## 📂 Project Structure

```text
village-clinic-digitizer/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── package.json
│   ├── server.js
│   └── resetAdminPassword.js
│
├── frontend/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── app.js
│   │   ├── login.js
│   │   ├── ocr.js
│   │   ├── offline-db.js
│   │   ├── offline-sync.js
│   │   └── patient-details.js
│   ├── index.html
│   ├── login.html
│   ├── forgot-password.html
│   ├── ocr.html
│   ├── patient-details.html
│   └── service-worker.js
│
└── README.md
```

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js
- npm
- MongoDB Atlas account
- Git
- Visual Studio Code

### Step 1: Clone the Repository

```bash
git clone https://github.com/Vishal-rathod-33/Village-clinic-Digitizer.git
```

### Step 2: Open the Project

```bash
cd Village-clinic-Digitizer
```

### Step 3: Install Backend Dependencies

```bash
cd backend
npm install
```

### Step 4: Configure Environment Variables

Create a `.env` file inside the backend folder.

Add the environment variables required by your backend configuration.

Example:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Use the exact variable names expected by your source code. Never upload your actual `.env` file or credentials to GitHub.

### Step 5: Start the Backend Server

Run the start command configured in `backend/package.json`.

For example, if your project uses `server.js` directly:

```bash
node server.js
```

If you have a configured development script, you can use:

```bash
npm run dev
```

### Step 6: Run the Frontend

Open the `frontend` folder using the VS Code Live Server extension, or serve it through a local web server.

Make sure the frontend API configuration points to the correct backend URL.

---

## 🗄️ Database

The application uses MongoDB Atlas as its central database.

Major data models include:

- Patient
- Visit
- User
- Password Reset

IndexedDB is used for local browser storage to support selected offline operations.

---

## 🔄 Offline-First Workflow

1. The user performs a supported operation in the application.
2. When online, data can be sent to the backend.
3. When offline, supported data is stored locally using IndexedDB.
4. The application tracks pending changes.
5. When internet connectivity returns, pending changes can be synchronized with the backend.
6. Local synchronization status is updated after successful processing.

---

## 🧪 Testing

The following areas are included in the testing process:

- Patient registration and retrieval.
- Patient information updates.
- Visit creation and management.
- Patient and visit relationships.
- Offline patient and visit operations.
- Synchronization behaviour.
- Backend API testing using Postman.
- Input validation and error handling.

---

## 🚀 Future Enhancements

- Role-based access control improvements.
- Enhanced patient data security.
- Automated database backup.
- Advanced reporting and analytics.
- Improved OCR accuracy for medical documents.
- Better synchronization conflict handling.
- Additional clinic management modules.

---

## 👨‍💻 Developer

**Vishal Rathod**

Computer Science and Engineering

Bheemanna Khandre Institute of Technology, Bhalki

- GitHub: https://github.com/Vishal-rathod-33
- LinkedIn: https://www.linkedin.com/in/vishal-rathod33/

---

## 📄 License

This project is developed for academic and educational purposes.

---

### ⭐ If you find this project interesting, consider giving the repository a star!

## 📸 Application Screenshot

### Dashboard

![Village Clinic Digitizer Dashboard](screenshots/dashboard.png)