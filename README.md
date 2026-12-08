# Interview Room

A real-time mock interview platform where interviewers and candidates collaborate in a shared coding environment. Users can solve programming questions, execute code, track interview time, and review performance through feedback and session history.

## Features

- **Authentication:** Secure registration and login using JWT and bcrypt.
- **Interview Rooms:** Create and join rooms with interviewer, candidate and observer roles.
- **Live Collaboration:** Real-time code synchronization using Socket.IO.
- **Code Editor:** Integrated Monaco Editor for writing solutions.
- **Code Execution:** Run code with custom input and submit solutions against hidden test cases.
- **Question Bank:** Programming questions selected by the interviewer.
- **Shared Timer:** Synchronized interview countdown.
- **Feedback & History:** Save interview results, final code and interviewer feedback.

## Tech Stack

- **Frontend:** React, Vite, JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MongoDB, Mongoose
- **Real-Time Communication:** Socket.IO
- **Authentication:** JWT, bcrypt
- **Code Editor:** Monaco Editor
- **Code Execution:** OnlineCompiler.io (Judge0-compatible API)

## Project Structure

```text
interview-room/
├── client/       # React frontend
├── server/       # Node.js and Express backend
├── package.json
└── README.md
```

## Getting Started

**1. Install dependencies**

```bash
npm run install:all
```

**2. Configure environment variables**

Create the required `.env` files using the provided `.env.example` templates. Add your MongoDB connection string, JWT secret and code execution API credentials.

**3. Start the application**

```bash
npm run dev
```

The frontend runs at `http://localhost:5173` and the backend at `http://localhost:5000`.

For additional setup details, refer to the environment variable examples in the project.

---

**Interview Room — Collaborative coding interviews, simplified.**