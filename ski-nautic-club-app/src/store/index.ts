import { createStore } from 'vuex';

const store = createStore({
  state: {
    user: null,
    bookings: [],
    employees: [],
    licensePurchased: false,
  },
  mutations: {
    setUser(state, user) {
      state.user = user;
    },
    addBooking(state, booking) {
      state.bookings.push(booking);
    },
    removeBooking(state, bookingId) {
      state.bookings = state.bookings.filter(booking => booking.id !== bookingId);
    },
    setEmployees(state, employees) {
      state.employees = employees;
    },
    setLicensePurchased(state, status) {
      state.licensePurchased = status;
    },
  },
  actions: {
    login({ commit }, user) {
      commit('setUser', user);
    },
    logout({ commit }) {
      commit('setUser', null);
    },
    bookSlot({ commit }, booking) {
      commit('addBooking', booking);
    },
    deleteBooking({ commit }, bookingId) {
      commit('removeBooking', bookingId);
    },
    fetchEmployees({ commit }) {
      // Fetch employees from an API or database
      const employees = []; // Replace with actual fetch logic
      commit('setEmployees', employees);
    },
    purchaseLicense({ commit }) {
      commit('setLicensePurchased', true);
    },
  },
  getters: {
    isAuthenticated(state) {
      return !!state.user;
    },
    currentBookings(state) {
      return state.bookings;
    },
    allEmployees(state) {
      return state.employees;
    },
    isLicensePurchased(state) {
      return state.licensePurchased;
    },
  },
});

export default store;