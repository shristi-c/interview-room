# Interview Room

A real-time collaborative platform for conducting technical mock interviews. Interviewers and candidates can join a shared room, solve coding problems together, and review interview performance.

## Features

- **User Authentication** – Secure registration and login using JWT and bcrypt.
- **Interview Rooms** – Create and join rooms with interviewer, candidate, and observer roles.
- **Real-time Collaboration** – Synchronize code and interview activities using Socket.IO.
- **Code Editor** – Write and edit solutions using Monaco Editor.
- **Code Execution** – Run code with custom input and submit solutions against hidden test cases.
- **Question Bank** – Select programming questions for interview sessions.
- **Shared Timer** – Keep interview sessions synchronized.
- **Feedback & History** – Save submissions, final code, interview results, and feedback.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Real-time | Socket.IO |
| Authentication | JWT, bcrypt |
| Code Editor | Monaco Editor |
| Code Execution | OnlineCompiler.io (Judge0-compatible API) |

## Project Structure

```text
interview-room/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── api/
│   └── package.json
│
├── server/
│   ├── config/
│   ├── constants/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── sockets/
│   └── utils/
│
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB (local or Atlas)
- Code execution API credentials

### 1. Clone the repository

```bash
git clone https://github.com/shristi-c/interview-room.git
cd interview-room
```

### 2. Install dependencies

```bash
npm run install:all
```

### 3. Configure environment variables

Create local environment files using the provided examples:

- `server/.env.example` → `server/.env`
- `client/.env.example` → `client/.env`

Configure your MongoDB connection, JWT secret, code execution API settings, and frontend API URL.

Keep actual credentials in `.env` files. Never commit them.

### 4. Start the application

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

---

**Interview Room** · Collaborative coding interviews, simplified.