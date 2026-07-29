
🎯 Project Name
JobTrack – Smart Job Application Tracker & Career Assistant


📝 Problem Statement
Job seekers apply for jobs through multiple platforms such as LinkedIn, Naukri, Indeed, and company career portals. As the number of applications increases, it becomes difficult to manually track application status, interview schedules, rejection emails, and follow-ups.

JobTrack automates this process by integrating with Gmail, tracking applications, discovering jobs, and helping users prepare for interviews from a single platform.

💡 Solution
JobTrack is a web application that automatically detects job-related emails from Gmail, extracts important information such as company name, role, and application status, and organizes everything into a centralized dashboard.

It also provides job search, interview preparation, analytics, and scheduling features to simplify the job search process.

🚀 Major Features

 1. User Authentication

* Secure Login & Registration
* Google OAuth
* JWT Authentication
* User Profile Management



 2. Gmail Integration

* Connect Gmail Account
* Automatic Email Synchronization
* Background Email Fetching



 3. Smart Email Processing

* Detect Job-related Emails
* Extract Company Name
* Extract Job Role
* Identify Application Status
* Duplicate Detection
* Automatically Create Applications



 4. Application Tracker

* Track All Applications
* Update Status
* Search & Filter
* Timeline View
* Notes Management



 5. Job Discovery

* Search Jobs
* Filter Jobs
* Save Jobs
* Track Interesting Jobs


 6. AI Interview Preparation

* AI-generated Interview Questions
* Company Information
* Interview Notes
* Interview Scheduling



7. Dashboard & Analytics

* Total Applications
* Response Rate
* Interview Rate
* Offer Rate
* Application Statistics


 8. Background Automation

* Automatic Gmail Synchronization
* Email Processing
* Notifications & Reminders


 🛠️ Technology Stack

 Frontend

* React.js
* JavaScript
* Tailwind CSS
* Axios


 Backend

* Django
* Django REST Framework
* Python



 Database

* MySQL


 Background Processing

* Celery
* Redis



 Authentication

* Google OAuth
* JWT Authentication


# 🔗 APIs Used

### Gmail API

* Fetches job-related emails from the user's Gmail account.

### Google OAuth API

* Secure Google Sign-In and Gmail account authorization.

### Google Calendar API

* Schedules interviews and manages reminders.

### Adzuna Job Search API

* Retrieves job listings based on user preferences.

### Gemini API (or OpenAI API)

* Generates interview questions and provides AI-based interview preparation assistance.



# 📌 Project Workflow

User Login
      ↓
Connect Gmail
      ↓
Fetch Emails
      ↓
Parse Emails
      ↓
Extract Company & Role
      ↓
Create Application
      ↓
Track Status
      ↓
Dashboard & Analytics
      ↓
Interview Preparation


Unique Selling Points (USP)

* Automatic job application tracking from Gmail.
* AI-powered interview preparation.
* Integrated job search using Adzuna.
* Interview scheduling with Google Calendar.
* Centralized dashboard for all job applications.
* Automated background synchronization using Celery and Redis.

Summary:
 "JobTrack is a smart job application tracking platform that helps job seekers manage their entire job search in one place. Instead of manually tracking applications across different job portals and emails, users connect their Gmail account through Google OAuth. The system automatically fetches job-related emails using the Gmail API, extracts details like company name, role, and application status, and updates the application tracker. It also integrates the Adzuna API for job discovery, the Google Calendar API for interview scheduling, and the Gemini API to generate interview preparation questions. The application is built using React, Django REST Framework, MySQL, Celery, and Redis, providing an automated and user-friendly career management platform."