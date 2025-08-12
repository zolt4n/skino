<template>
  <div class="main-page">
    <img src="../assets/club-photo.jpg" alt="Ski Nautic Club" class="club-photo" />
    <div class="login-create-account">
      <LoginSection />
      <CreateAccount />
    </div>
    <ContactInfo />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import LoginSection from '../components/LoginSection.vue';
import CreateAccount from '../components/CreateAccount.vue';
import ContactInfo from '../components/ContactInfo.vue';

export default defineComponent({
  components: {
    LoginSection,
    CreateAccount,
    ContactInfo
  }
});
</script>

<style scoped>
.main-page {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.club-photo {
  width: 100%;
  height: auto;
}

.login-create-account {
  margin-top: 20px;
}
</style>