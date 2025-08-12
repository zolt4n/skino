<template>
  <div class="booking-form">
    <h2>Book Your Slot</h2>
    <form @submit.prevent="submitBooking">
      <div>
        <label for="bookingType">Booking Type:</label>
        <select v-model="bookingType" id="bookingType">
          <option value="adult">Adult</option>
          <option value="child">Child</option>
        </select>
      </div>
      <div>
        <label for="date">Date:</label>
        <input type="date" v-model="date" id="date" required />
      </div>
      <div>
        <label for="time">Time:</label>
        <input type="time" v-model="time" id="time" required />
      </div>
      <div>
        <label for="quantity">Quantity:</label>
        <input type="number" v-model="quantity" id="quantity" min="1" required />
      </div>
      <button type="submit">Book Now</button>
    </form>
    <div v-if="errorMessage" class="error">{{ errorMessage }}</div>
    <div v-if="successMessage" class="success">{{ successMessage }}</div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue';

export default defineComponent({
  name: 'BookingForm',
  setup() {
    const bookingType = ref('adult');
    const date = ref('');
    const time = ref('');
    const quantity = ref(1);
    const errorMessage = ref('');
    const successMessage = ref('');

    const submitBooking = () => {
      if (!date.value || !time.value) {
        errorMessage.value = 'Please fill in all fields.';
        successMessage.value = '';
        return;
      }
      // Logic to handle booking submission
      successMessage.value = `Successfully booked ${quantity.value} ${bookingType.value}(s) on ${date.value} at ${time.value}.`;
      errorMessage.value = '';
    };

    return {
      bookingType,
      date,
      time,
      quantity,
      errorMessage,
      successMessage,
      submitBooking,
    };
  },
});
</script>

<style scoped>
.booking-form {
  max-width: 400px;
  margin: auto;
  padding: 20px;
  border: 1px solid #ccc;
  border-radius: 5px;
}

.error {
  color: red;
}

.success {
  color: green;
}
</style>