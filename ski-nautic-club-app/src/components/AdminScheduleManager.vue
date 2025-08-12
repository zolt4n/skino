<template>
  <div class="admin-schedule-manager">
    <h1>Employee Schedule Management</h1>
    <table>
      <thead>
        <tr>
          <th>Employee Name</th>
          <th>Schedule</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="employee in employees" :key="employee.id">
          <td>{{ employee.name }}</td>
          <td>{{ employee.schedule }}</td>
          <td>
            <button @click="editSchedule(employee.id)">Edit</button>
            <button @click="deleteSchedule(employee.id)">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>
    <button @click="addSchedule">Add New Schedule</button>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';

export default defineComponent({
  data() {
    return {
      employees: [
        { id: 1, name: 'John Doe', schedule: 'Mon-Fri 9am-5pm' },
        { id: 2, name: 'Jane Smith', schedule: 'Tue-Sat 10am-6pm' },
      ],
    };
  },
  methods: {
    editSchedule(id: number) {
      // Logic to edit the schedule of the employee
    },
    deleteSchedule(id: number) {
      // Logic to delete the schedule of the employee
    },
    addSchedule() {
      // Logic to add a new schedule for an employee
    },
  },
});
</script>

<style scoped>
.admin-schedule-manager {
  padding: 20px;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th, td {
  border: 1px solid #ddd;
  padding: 8px;
}
th {
  background-color: #f2f2f2;
}
button {
  margin: 5px;
}
</style>