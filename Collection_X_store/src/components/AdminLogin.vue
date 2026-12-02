<script setup>
import { ref } from 'vue';
import { supabase } from '@/lib/supabase';
const emit = defineEmits(['signedIn']);
const email = ref('');
const password = ref('');
const show = ref(false);
const loading = ref(false);
const error = ref('');
async function signIn() {
    loading.value = true;
    error.value = '';
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.value, password: password.value });
    loading.value = false;
    if (err)
        error.value = 'Email or password is incorrect.';
    else
        emit('signedIn');
}
</script>

<template>
  <v-main style="background: #26262A">
    <v-container class="d-flex align-center justify-center" style="min-height: 100vh">
      <v-card width="400" max-width="100%" class="pa-6">
        <div class="text-center mb-4">
          <v-icon icon="mdi-shield-account-outline" size="40" color="#26262A" />
          <h1 class="text-h5 mt-2">Collection X member</h1>
        </div>
        <v-alert v-if="error" type="error" variant="tonal" density="compact" class="mb-3">{{ error }}</v-alert>
        <v-form @submit.prevent="signIn">
          <v-text-field v-model="email" label="Email" type="email" autocomplete="username" required />
          <v-text-field
            v-model="password" label="Password" autocomplete="current-password" required
            :type="show ? 'text' : 'password'"
            :append-inner-icon="show ? 'mdi-eye-off' : 'mdi-eye'" @click:append-inner="show = !show"
          />
          <v-btn type="submit" block size="large" :loading="loading" color="#26262A">Sign in</v-btn>
        </v-form>
        <v-btn to="/" variant="text" block class="mt-2">Back to shop</v-btn>
      </v-card>
    </v-container>
  </v-main>
</template>
