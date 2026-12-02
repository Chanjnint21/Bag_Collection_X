<script setup>
import { computed, ref, watch } from 'vue';
import { useDisplay } from 'vuetify';
import { supabase } from '@/lib/supabase';
import { formatPrice, stockStatus } from '@/lib/format';
import { useSnack } from '@/composables/useSnack';
const props = defineProps({ modelValue: Boolean, product: { type: Object, default: null } });
const emit = defineEmits(['update:modelValue']);
const { mobile } = useDisplay();
const { notify } = useSnack();
const formRef = ref();
const sending = ref(false);
const form = ref({ name: '', contact: '', quantity: 1, message: '' });
const status = computed(() => (props.product ? stockStatus(props.product.stock_quantity) : null));
watch(() => [props.modelValue, props.product], ([open, p]) => {
    if (open && p) {
        form.value = {
            name: '', contact: '', quantity: 1,
            message: `Hi, I'm interested in "${p.name}" (${formatPrice(p.price)}). `,
        };
    }
});
const rules = {
    required: (v) => (v !== '' && v != null) || 'This field is required',
    contact: (v) => /^\S+@\S+\.\S+$/.test(v) || /^@?[A-Za-z0-9_]{5,}$/.test(v) || /^\+?[\d\s()-]{7,}$/.test(v) ||
        'Enter an email, phone number, or Telegram @username',
    qty: (v) => (Number.isInteger(+v) && +v >= 1 && +v <= 999) || 'Enter a quantity from 1 to 999',
};
async function submit() {
    const { valid } = await formRef.value.validate();
    if (!valid || !props.product)
        return;
    sending.value = true;
    const id = crypto.randomUUID(); // client-side id: anonymous users cannot SELECT inquiries back
    const { error } = await supabase.from('inquiries').insert({
        id,
        product_id: props.product.id,
        customer_name: form.value.name.trim(),
        customer_contact: form.value.contact.trim(),
        quantity: Number(form.value.quantity),
        message: form.value.message.trim(),
    });
    if (error) {
        sending.value = false;
        notify('Could not send your inquiry. Please try again.', 'error');
        return;
    }
    // Email the owner; the inquiry is already saved either way.
    supabase.functions.invoke('send-inquiry-email', { body: { inquiry_id: id } }).catch(() => { });
    sending.value = false;
    emit('update:modelValue', false);
    notify('Inquiry sent. We will get back to you soon.');
}
</script>

<template>
  <v-dialog
    :model-value="modelValue" max-width="960" :fullscreen="mobile" scrollable
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card v-if="product">
      <v-toolbar flat density="comfortable" color="surface">
        <v-toolbar-title class="text-body-1 font-weight-bold">{{ product.name }}</v-toolbar-title>
        <v-btn icon="mdi-close" aria-label="Close" @click="emit('update:modelValue', false)" />
      </v-toolbar>
      <v-divider />
      <v-card-text class="pa-0">
        <v-row no-gutters>
          <v-col cols="12" md="6">
            <v-img :src="product.image_url ?? ''" aspect-ratio="1" cover class="bg-grey-lighten-3" />
          </v-col>
          <v-col cols="12" md="6" class="pa-5">
            <div class="d-flex align-center ga-2 mb-2">
              <v-chip v-if="product.categories" size="small" label>{{ product.categories.name }}</v-chip>
              <v-chip v-if="status" :color="status.color" size="small" :prepend-icon="status.icon" variant="tonal">
                {{ status.label }}<template v-if="product.stock_quantity > 0"> ({{ product.stock_quantity }} left)</template>
              </v-chip>
            </div>
            <div class="text-h5 mb-2">{{ formatPrice(product.price) }}</div>
            <p class="text-body-2 text-medium-emphasis mb-4">{{ product.description || 'No description yet.' }}</p>

            <v-form ref="formRef" @submit.prevent="submit">
              <v-text-field v-model="form.name" label="Your name" :rules="[rules.required]" autocomplete="name" />
              <v-text-field
                v-model="form.contact" label="Email, phone, or Telegram"
                :rules="[rules.required, rules.contact]" autocomplete="email"
              />
              <v-text-field v-model.number="form.quantity" label="Desired quantity" type="number" min="1" :rules="[rules.qty]" />
              <v-textarea v-model="form.message" label="Message" rows="3" auto-grow :rules="[rules.required]" />
              <v-btn type="submit" color="primary" size="large" block :loading="sending">Send inquiry</v-btn>
            </v-form>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>
