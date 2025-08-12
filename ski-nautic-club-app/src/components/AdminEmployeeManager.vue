<template>
  <div class="admin-employee-manager">
    <h1>Employee Management</h1>
    <div>
      <h2>Add New Employee</h2>
      <form @submit.prevent="addEmployee">
        <input v-model="newEmployee.name" placeholder="Employee Name" required />
        <input v-model="newEmployee.position" placeholder="Position" required />
        <button type="submit">Add Employee</button>
      </form>
    </div>
    <div>
      <h2>Current Employees</h2>
      <ul>
        <li v-for="employee in employees" :key="employee.id">
          {{ employee.name }} - {{ employee.position }}
          <button @click="removeEmployee(employee.id)">Remove</button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue';

export default defineComponent({
  name: 'AdminEmployeeManager',
  setup() {
    const employees = ref<{ id: number; name: string; position: string }[]>([]);
    const newEmployee = ref<{ name: string; position: string }>({ name: '', position: '' });
    let nextId = 1;

    const addEmployee = () => {
      employees.value.push({ id: nextId++, name: newEmployee.value.name, position: newEmployee.value.position });
      newEmployee.value.name = '';
      newEmployee.value.position = '';
    };

    const removeEmployee = (id: number) => {
      employees.value = employees.value.filter(employee => employee.id !== id);
    };

    return {
      employees,
      newEmployee,
      addEmployee,
      removeEmployee,
    };
  },
});
</script>

<style scoped>
.admin-employee-manager {
  padding: 20px;
}

.admin-employee-manager h1 {
  margin-bottom: 20px;
}

.admin-employee-manager form {
  margin-bottom: 20px;
}

.admin-employee-manager ul {
  list-style-type: none;
  padding: 0;
}

.admin-employee-manager li {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
}
</style>