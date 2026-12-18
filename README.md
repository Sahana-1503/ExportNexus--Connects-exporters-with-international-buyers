# ExportNexus – AI-Powered Global Buyer Intelligence Platform

ExportNexus is an AI-powered buyer intelligence and outreach platform designed to help businesses organize international buyer information, evaluate potential leads, and manage export-oriented email campaigns.

The platform brings buyer management, email validation, AI-based classification, campaign drafting, and analytics together in one workspace.

## Key Features

### 1. Buyer Management
- Add and manage international buyer records.
- Search and filter buyers.
- Import buyer information through CSV files.
- Store company and contact information in a centralized database.

### 2. Email Validation
- Validate email formats and domains.
- Identify invalid and pending email records.
- View email validation status.

### 3. AI Buyer Classification
- Integrate Google Gemini AI for buyer classification.
- Classify buyer entities as businesses or individuals.
- Analyze business categories and buyer relevance.
- Support individual and batch classification.

### 4. Email Campaign Management
- Create personalized email campaign drafts.
- Select buyers as campaign recipients.
- Preview campaign content.
- Save and manage campaign drafts.
- View campaign history.

### 5. Reports and Analytics
- Monitor total buyers and classification status.
- Analyze buyers by country and source.
- Track email validation status.
- View campaign statistics and classification breakdowns.

## Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| UI Styling | CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| AI Integration | Google Gemini API |
| Data Visualization | Recharts |
| HTTP Client | Axios |
| Icons | Lucide React |
| API Documentation | Swagger / OpenAPI |

## Project Structure

```text
ExportNexus/
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── database.py
│   │   └── main.py
│   │
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── App.css
│   │
│   └── package.json
│
├── .gitignore
└── README.md
```

*The structure above represents the intended organization; adjust it to match the actual files in your repository.*

## Installation and Setup

### Prerequisites
- Python 3.12+
- Node.js and npm
- PostgreSQL
- Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/ExportNexus.git
cd ExportNexus
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your environment variables in a `.env` file:

```env
DATABASE_URL=your_postgresql_connection_string
GEMINI_API_KEY=your_gemini_api_key
```

Start the backend:

```bash
python -m uvicorn app.main:app --reload
```

Backend URL: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## Current Implementation Status

| Module | Status |
|---|---|
| Dashboard | Implemented |
| Buyer Management | Implemented |
| CSV Import | Implemented |
| Email Validation | Implemented |
| Gemini AI Classification | Implemented |
| Email Campaign Drafts | Implemented |
| Reports and Analytics | Implemented |
| External Automated Buyer Discovery | Planned |
| Gmail Email Sending | Planned |
| PDF Email Attachments | Planned |

## Security

- Store API keys and database credentials in environment variables.
- Do not commit `.env` files or other sensitive credentials.
- Review buyer contact data before initiating outreach.

## Future Enhancements

- Integration with external buyer discovery APIs.
- Automated international buyer research.
- Gmail integration for campaign delivery.
- PDF product catalogue attachments.
- Duplicate buyer detection and prevention.
- Enhanced campaign tracking and reporting.

## Project Purpose

ExportNexus aims to simplify international buyer management by combining structured lead management, AI-assisted classification, email workflows, and export analytics into a single platform.

---

**ExportNexus – Connecting Businesses to Global Opportunities.**
