export interface User {
  id: number;
  username: string;
  email: string;
  password: string;
  children?: Child[];
}

export interface Child {
  id: number;
  name: string;
  age: number;
}

export interface Booking {
  id: number;
  userId: number;
  date: string;
  timeSlot: string;
  type: 'adult' | 'child';
}

export interface Employee {
  id: number;
  name: string;
  role: string;
  schedule: Schedule[];
}

export interface Schedule {
  day: string;
  startTime: string;
  endTime: string;
}