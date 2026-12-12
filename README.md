# Smart University Timetable System

An automated university timetable management system with lecture notifications using Gmail API.

## Features

- View and manage university lectures.
- Add, update, and delete lecture schedules.
- Register and manage students.
- Organize students and lectures by section.
- Detect duplicate lectures and room conflicts.
- Send automated student lecture-start notifications.
- Send teachers daily and next-day schedule reminders.
- Track sent notifications to prevent duplicate emails.
- Use Gmail API with OAuth 2.0 authentication.
- Store timetable and student records in SQLite.

## Technology Stack

**Frontend**
- HTML5
- CSS3
- JavaScript

**Backend**
- Node.js
- Express.js
- SQLite
- Gmail API
- Google OAuth 2.0
- node-cron

## Project Structure

```text
Smart-University-TimeTable/
├── backend/
│   ├── database.js
│   ├── email-service.js
│   ├── gmail-oauth.js
│   ├── notification-scheduler.js
│   ├── server.js
│   └── package.json
├── index.html
├── script.js
├── style.css
└── README.md
```

## Installation

1. Clone the repository:

```bash
git clone https://github.com/engrirfanakbar19-blip/Smart-University-TimeTable.git
```

2. Open the backend folder:

```bash
cd Smart-University-TimeTable/backend
```

3. Install dependencies:

```bash
npm install
```

4. Configure the required environment variables in a local `.env` file. Never commit credentials or OAuth tokens.

5. Start the backend:

```bash
npm run dev
```

6. Open `index.html` in your browser to access the frontend.

## Notification Schedule

- Student notification: At the scheduled lecture start time.
- Teacher reminder: 7:00 AM for today's lectures.
- Teacher reminder: 8:00 PM for tomorrow's lectures.
- Time zone: Asia/Karachi.
- Scheduled teaching days: Monday–Friday.

Notifications are disabled by default until explicitly enabled in the backend environment configuration.

## Security

- OAuth 2.0 authentication for Gmail.
- Private credentials and database files excluded through `.gitignore`.
- Notification logs help prevent duplicate messages.

## Project Status

Core frontend, backend APIs, database integration, Gmail API integration, and notification scheduler implemented.

## Author

**Irfan Akbar**

[LinkedIn](https://www.linkedin.com/in/engr-irfan-akbar)