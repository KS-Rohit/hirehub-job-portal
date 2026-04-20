# 🚀 HireHub — Smart Job Portal
### Final Year Project | Node.js Full-Stack Web Application

---

## 📌 Project Overview

HireHub is a full-stack Smart Job Portal built with Node.js, Express, MongoDB, and plain HTML/CSS/JS.  
It connects **Job Seekers** with **Employers** through a modern, responsive single-page interface.

---

## 🛠️ Tech Stack

| Layer       | Technology                        |
|-------------|-----------------------------------|
| Backend     | Node.js, Express.js               |
| Database    | MongoDB + Mongoose ODM            |
| Auth        | Express-Session + bcryptjs        |
| File Upload | Multer (PDF/DOC resume upload)    |
| Frontend    | HTML5, CSS3, Vanilla JavaScript   |
| Font        | Google Fonts (Syne + DM Sans)     |

---

## 📁 Project Structure

```
job-portal/
├── server.js           ← Main Express server (all routes + models)
├── package.json        ← Dependencies
├── uploads/            ← Uploaded resumes (auto-created)
└── public/
    └── index.html      ← Single-page frontend application
```

---

## ⚙️ Setup & Installation

### Prerequisites
- Node.js v18+
- MongoDB (running locally on port 27017)

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Start MongoDB (in a separate terminal)
mongod

# 3. Start the server
npm start          # Production
npm run dev        # Development (auto-restart with nodemon)

# 4. Open browser
http://localhost:3000
```

---

## 🔑 Key Features

### 👤 Authentication
- Register as **Job Seeker** or **Employer**
- Secure password hashing with bcryptjs
- Session-based login with persistent cookies
- Role-based access control (RBAC)

### 🔍 Job Seeker Features
- Browse & search all jobs (keyword, location, type)
- View detailed job descriptions
- Apply with cover letter + resume upload (PDF/DOC)
- Dashboard: track application status (Pending → Shortlisted → Rejected)
- Profile management with resume upload

### 🏢 Employer Features
- Post new job listings (title, type, salary, skills, requirements)
- Edit and delete job postings
- View all applicants per job
- Update applicant status (Pending / Reviewed / Shortlisted / Rejected)
- Dashboard: manage all listings

### 🌐 General
- Homepage stats (live jobs, seekers, applications)
- Latest jobs display on homepage
- Pagination for job listings
- Responsive design (mobile-friendly)
- File uploads for resumes

---

## 📡 REST API Endpoints

### Auth
| Method | Endpoint             | Description            |
|--------|----------------------|------------------------|
| POST   | /api/auth/register   | Register new user      |
| POST   | /api/auth/login      | Login                  |
| POST   | /api/auth/logout     | Logout                 |
| GET    | /api/auth/me         | Get current user       |

### Jobs
| Method | Endpoint             | Description                      |
|--------|----------------------|----------------------------------|
| GET    | /api/jobs            | Get all jobs (search, filter, page) |
| GET    | /api/jobs/:id        | Get single job                   |
| POST   | /api/jobs            | Post new job (employer only)     |
| PUT    | /api/jobs/:id        | Update job (employer only)       |
| DELETE | /api/jobs/:id        | Delete job (employer only)       |
| GET    | /api/employer/jobs   | Get employer's own jobs          |

### Applications
| Method | Endpoint                      | Description                   |
|--------|-------------------------------|-------------------------------|
| POST   | /api/apply/:jobId             | Apply to a job (seeker only)  |
| GET    | /api/my-applications          | My applications (seeker only) |
| GET    | /api/job-applications/:jobId  | Job applicants (employer only)|
| PUT    | /api/application/:id/status   | Update status (employer only) |

### Misc
| Method | Endpoint    | Description          |
|--------|-------------|----------------------|
| GET    | /api/stats  | Platform statistics  |
| GET    | /api/profile| Get user profile     |
| PUT    | /api/profile| Update user profile  |

---

## 🗃️ Database Schema

### User
```js
{ name, email, password (hashed), role: ['jobseeker'|'employer'],
  profile: { phone, location, bio, skills[], resume, company, website } }
```

### Job
```js
{ title, company, location, type, salary, description,
  requirements[], skills[], employer (ref), isActive, applicants[] }
```

### Application
```js
{ job (ref), applicant (ref), resume, coverLetter,
  status: ['pending'|'reviewed'|'shortlisted'|'rejected'] }
```

---

## 🧪 Sample Test Data

**Job Seeker:**
- Email: seeker@test.com | Password: test123

**Employer:**
- Email: employer@test.com | Password: test123

*(Register via the UI to create these accounts)*

---

## 🎓 Academic Information

- **Project Title:** HireHub — Smart Job Portal
- **Technology:** Node.js, Express.js, MongoDB, HTML/CSS/JS
- **Project Type:** Full-Stack Web Application
- **Domain:** Web Technologies / Software Engineering

### Modules Covered
1. User Authentication & Authorization
2. RESTful API Design
3. NoSQL Database Design (MongoDB)
4. File Handling & Upload (Multer)
5. Session Management
6. Role-Based Access Control (RBAC)
7. Frontend SPA without frameworks
8. Responsive UI/UX Design

---

## 🔮 Future Enhancements

- Email notifications (Nodemailer)
- JWT-based authentication
- Admin panel
- Job recommendations (AI/ML)
- Real-time chat between employer & applicant
- LinkedIn OAuth login
- Payment gateway for premium job postings

---

*Built with ❤️ using Node.js*
