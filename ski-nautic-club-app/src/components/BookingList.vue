<template>
  <div>
    <h2>Your Current Bookings</h2>
    <ul>
      <li v-for="booking in bookings" :key="booking.id">
        <p><strong>Booking ID:</strong> {{ booking.id }}</p>
        <p><strong>Date:</strong> {{ booking.date }}</p>
        <p><strong>Time:</strong> {{ booking.time }}</p>
        <p><strong>Type:</strong> {{ booking.type }}</p>
      </li>
    </ul>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { useStore } from 'vuex';

export default defineComponent({
  name: 'BookingList',
  setup() {
    const store = useStore();
    const bookings = store.state.bookings; // Assuming bookings are stored in Vuex state

    return {
      bookings,
    };
  },
});
</script>

<style scoped>
h2 {
  margin-bottom: 20px;
}
ul {
  list-style-type: none;
  padding: 0;
}
li {
  border: 1px solid #ccc;
  padding: 10px;
  margin-bottom: 10px;
}
</style>