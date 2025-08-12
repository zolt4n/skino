<template>
  <div class="booking-page">
    <h1>Booking Interface</h1>
    <BookingForm />
    <LicensePurchase />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import BookingForm from '../components/BookingForm.vue';
import LicensePurchase from '../components/LicensePurchase.vue';

export default defineComponent({
  components: {
    BookingForm,
    LicensePurchase
  }
});
</script>

<style scoped>
.booking-page {
  padding: 20px;
}
</style>