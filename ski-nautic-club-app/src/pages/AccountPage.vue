<template>
  <div class="account-page">
    <h1>Account Management</h1>
    <AccountManagement />
    <LicensePurchase />
    <BookingList />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import AccountManagement from '@/components/AccountManagement.vue';
import LicensePurchase from '@/components/LicensePurchase.vue';
import BookingList from '@/components/BookingList.vue';

export default defineComponent({
  name: 'AccountPage',
  components: {
    AccountManagement,
    LicensePurchase,
    BookingList,
  },
});
</script>

<style scoped>
.account-page {
  padding: 20px;
}
</style>