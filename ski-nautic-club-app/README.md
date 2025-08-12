# Ski Nautic Club App

## Overview
The Ski Nautic Club App is a Vue 3 web application designed to facilitate bookings and account management for a ski nautic club. The application includes features for user authentication, booking management, and administrative controls.

## Features
- **Main Page**: Displays a photo of the club, login/create account section, and contact information.
- **Booking System**: Allows users to book time slots for adults and kids, including bulk booking options.
- **Account Management**: Users can manage their accounts by adding children or adults.
- **Current Bookings View**: Users can view their current bookings.
- **Ski Nautic Booking Interface**: A dedicated interface for booking at the ski nautic club.
- **Admin View**: Admins can manage employees and their schedules.
- **Mandatory License Purchase**: Users must purchase an annual license to ski.

## Project Structure
```
ski-nautic-club-app
├── public
│   └── index.html
├── src
│   ├── assets
│   ├── components
│   │   ├── LoginSection.vue
│   │   ├── CreateAccount.vue
│   │   ├── ContactInfo.vue
│   │   ├── BookingForm.vue
│   │   ├── BookingList.vue
│   │   ├── AccountManagement.vue
│   │   ├── LicensePurchase.vue
│   │   ├── AdminEmployeeManager.vue
│   │   └── AdminScheduleManager.vue
│   ├── pages
│   │   ├── MainPage.vue
│   │   ├── BookingPage.vue
│   │   ├── AccountPage.vue
│   │   ├── CurrentBookingsPage.vue
│   │   ├── SkiNauticBookingPage.vue
│   │   └── AdminPage.vue
│   ├── router
│   │   └── index.ts
│   ├── store
│   │   └── index.ts
│   ├── types
│   │   └── index.ts
│   ├── App.vue
│   └── main.ts
├── package.json
├── tsconfig.json
└── README.md
```

## Setup Instructions
1. Clone the repository:
   ```
   git clone <repository-url>
   ```
2. Navigate to the project directory:
   ```
   cd ski-nautic-club-app
   ```
3. Install dependencies:
   ```
   npm install
   ```
4. Run the application:
   ```
   npm run serve
   ```

## Usage
- Navigate to the main page to log in or create an account.
- Use the booking system to reserve time slots.
- Access account management to add family members.
- Admins can manage employees and schedules through the admin interface.

## License
This project requires an annual license purchase for skiers. Please ensure you have the necessary license before booking.

## Contributing
Contributions are welcome! Please submit a pull request or open an issue for any enhancements or bug fixes.