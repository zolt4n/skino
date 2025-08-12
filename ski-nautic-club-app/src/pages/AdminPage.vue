<template>
  <div class="admin-page">
    <h1>Admin Dashboard</h1>
    <section>
      <h2>Employee Management</h2>
      <AdminEmployeeManager />
    </section>
    <section>
      <h2>Schedule Management</h2>
      <AdminScheduleManager />
    </section>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import AdminEmployeeManager from '@/components/AdminEmployeeManager.vue';
import AdminScheduleManager from '@/components/AdminScheduleManager.vue';

export default defineComponent({
  name: 'AdminPage',
  components: {
    AdminEmployeeManager,
    AdminScheduleManager
  }
});
</script>

<style scoped>
.admin-page {
  padding: 20px;
}
.admin-page h1 {
  margin-bottom: 20px;
}
.admin-page section {
  margin-bottom: 40px;
}
</style>