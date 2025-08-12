<template>
  <div class="current-bookings">
    <h1>Your Current Bookings</h1>
    <BookingList />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import BookingList from '../components/BookingList.vue';

export default defineComponent({
  name: 'CurrentBookingsPage',
  components: {
    BookingList
  }
});
</script>

<style scoped>
.current-bookings {
  padding: 20px;
  text-align: center;
}
</style>