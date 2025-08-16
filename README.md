# Ski No - Nautic Ski Booking Website

A modern web application for booking nautic ski lessons with support for French and English languages.

## Features

- **Multi-language support**: French (default) and English
- **User authentication**: Registration and login system
- **Role-based access**: Admin and User views
- **Booking system**: 20-minute ski lessons for €40 (€20 for under 15)
- **Family management**: Add children and partners for booking
- **Package deals**: 10-tour pack with 20% discount
- **Boat types**: Kid boat and Big boat
- **Admin panel**: Manage prices, bookings, and instructor availability
- **Instructor page**: Dedicated instructor interface

## Tech Stack

- **Frontend**: React with TypeScript, Tailwind CSS
- **Backend**: Node.js with Express
- **Database**: SQLite (for development)
- **Authentication**: JWT tokens
- **Internationalization**: React-i18next

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm run install-all
   ```
3. Start the development servers:
   ```bash
   npm run dev
   ```

The application will be available at:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## Project Structure

```
ski-no/
├── client/          # React frontend
├── server/          # Node.js backend
├── database/        # SQLite database files
└── docs/           # Documentation
```

## Environment Variables

Create a `.env` file in the server directory:

```env
JWT_SECRET=your_jwt_secret_here
PORT=5000
NODE_ENV=development
```

## Database Setup

The SQLite database will be automatically created on first run. The schema includes:

- Users (with roles: admin, user)
- Bookings
- Lessons
- Instructors
- Boats
- Family members (children/partners)
- Pricing

## Usage

1. **Registration**: Users can create accounts with valid email
2. **Login**: Access user or admin dashboard
3. **Booking**: Purchase lessons and book available slots
4. **Family**: Add children/partners for group bookings
5. **Admin**: Manage prices, bookings, and instructor schedules

