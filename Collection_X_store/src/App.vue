<script setup>
import { snack } from '@/composables/useSnack';
</script>

<template>
  <v-app>
    <router-view />
    <v-snackbar v-model="snack.show" :color="snack.color" timeout="3500" location="bottom">
      {{ snack.text }}
      <template #actions>
        <v-btn variant="text" @click="snack.show = false">Close</v-btn>
      </template>
    </v-snackbar>
  </v-app>
</template>

<style>
html, body, .v-application { font-family: 'Instrument Sans', system-ui, sans-serif !important; }
h1, h2, h3, .v-toolbar-title { letter-spacing: -0.01em; }
</style>
