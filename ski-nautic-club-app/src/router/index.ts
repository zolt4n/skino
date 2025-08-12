import { createRouter, createWebHistory } from 'vue-router';
import MainPage from '../pages/MainPage.vue';
import BookingPage from '../pages/BookingPage.vue';
import AccountPage from '../pages/AccountPage.vue';
import CurrentBookingsPage from '../pages/CurrentBookingsPage.vue';
import SkiNauticBookingPage from '../pages/SkiNauticBookingPage.vue';
import AdminPage from '../pages/AdminPage.vue';

const routes = [
  {
    path: '/',
    name: 'MainPage',
    component: MainPage,
  },
  {
    path: '/booking',
    name: 'BookingPage',
    component: BookingPage,
  },
  {
    path: '/account',
    name: 'AccountPage',
    component: AccountPage,
  },
  {
    path: '/current-bookings',
    name: 'CurrentBookingsPage',
    component: CurrentBookingsPage,
  },
  {
    path: '/ski-nautic-booking',
    name: 'SkiNauticBookingPage',
    component: SkiNauticBookingPage,
  },
  {
    path: '/admin',
    name: 'AdminPage',
    component: AdminPage,
  },
];

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes,
});

export default router;