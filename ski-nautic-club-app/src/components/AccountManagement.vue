<template>
  <div class="account-management">
    <h2>Account Management</h2>
    <form @submit.prevent="addMember">
      <div>
        <label for="name">Name:</label>
        <input type="text" v-model="newMember.name" required />
      </div>
      <div>
        <label for="age">Age:</label>
        <input type="number" v-model="newMember.age" required />
      </div>
      <div>
        <label for="type">Type:</label>
        <select v-model="newMember.type" required>
          <option value="adult">Adult</option>
          <option value="child">Child</option>
        </select>
      </div>
      <button type="submit">Add Member</button>
    </form>

    <h3>Current Members</h3>
    <ul>
      <li v-for="member in members" :key="member.id">
        {{ member.name }} ({{ member.age }} years old, {{ member.type }})
        <button @click="removeMember(member.id)">Remove</button>
      </li>
    </ul>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue';

export default defineComponent({
  name: 'AccountManagement',
  setup() {
    const members = ref<{ id: number; name: string; age: number; type: string }[]>([]);
    const newMember = ref<{ name: string; age: number; type: string }>({
      name: '',
      age: 0,
      type: 'adult',
    });

    const addMember = () => {
      const id = members.value.length + 1;
      members.value.push({ id, ...newMember.value });
      newMember.value = { name: '', age: 0, type: 'adult' };
    };

    const removeMember = (id: number) => {
      members.value = members.value.filter(member => member.id !== id);
    };

    return {
      members,
      newMember,
      addMember,
      removeMember,
    };
  },
});
</script>

<style scoped>
.account-management {
  padding: 20px;
}

h2, h3 {
  margin-bottom: 10px;
}

form {
  margin-bottom: 20px;
}

input, select {
  margin-right: 10px;
}
</style>