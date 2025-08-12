<template>
  <div class="ski-nautic-booking">
    <h1>Ski Nautic Club Booking</h1>
    <BookingForm />
    <LicensePurchase />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import BookingForm from '../components/BookingForm.vue';
import LicensePurchase from '../components/LicensePurchase.vue';

export default defineComponent({
  name: 'SkiNauticBookingPage',
  components: {
    BookingForm,
    LicensePurchase
  }
});
</script>

<style scoped>
.ski-nautic-booking {
  padding: 20px;
  text-align: center;
}
</style>