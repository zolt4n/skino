<template>
  <div class="license-purchase">
    <h2>Annual License Purchase</h2>
    <p>To participate in skiing activities, an annual license is required.</p>
    <form @submit.prevent="purchaseLicense">
      <div>
        <label for="name">Name:</label>
        <input type="text" v-model="licenseHolder.name" required />
      </div>
      <div>
        <label for="email">Email:</label>
        <input type="email" v-model="licenseHolder.email" required />
      </div>
      <div>
        <label for="paymentMethod">Payment Method:</label>
        <select v-model="licenseHolder.paymentMethod" required>
          <option value="creditCard">Credit Card</option>
          <option value="paypal">PayPal</option>
        </select>
      </div>
      <button type="submit">Purchase License</button>
    </form>
    <div v-if="message">{{ message }}</div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue';

export default defineComponent({
  name: 'LicensePurchase',
  setup() {
    const licenseHolder = ref({
      name: '',
      email: '',
      paymentMethod: 'creditCard',
    });
    const message = ref('');

    const purchaseLicense = () => {
      // Logic to handle license purchase
      message.value = `License purchased successfully for ${licenseHolder.value.name}`;
      // Reset form
      licenseHolder.value.name = '';
      licenseHolder.value.email = '';
      licenseHolder.value.paymentMethod = 'creditCard';
    };

    return {
      licenseHolder,
      message,
      purchaseLicense,
    };
  },
});
</script>

<style scoped>
.license-purchase {
  max-width: 400px;
  margin: auto;
  padding: 20px;
  border: 1px solid #ccc;
  border-radius: 8px;
  background-color: #f9f9f9;
}
</style>