<script setup>
import { computed, ref, watch } from 'vue';
import { supabase, IMAGE_BUCKET } from '@/lib/supabase';
import { slugify } from '@/lib/format';
import { useSnack } from '@/composables/useSnack';
const props = defineProps({ modelValue: Boolean, product: { type: Object, default: null }, categories: { type: Array, default: () => [] } });
const emit = defineEmits(['update:modelValue', 'saved']);
const { notify } = useSnack();
const formRef = ref();
const saving = ref(false);
const file = ref(null);
const form = ref({ name: '', description: '', price: 0, stock_quantity: 0, category_id: null, image_url: null });
const preview = computed(() => (file.value ? URL.createObjectURL(file.value) : form.value.image_url));
watch(() => props.modelValue, (open) => {
    if (!open)
        return;
    file.value = null;
    const p = props.product;
    form.value = p
        ? { name: p.name, description: p.description ?? '', price: p.price, stock_quantity: p.stock_quantity, category_id: p.category_id, image_url: p.image_url }
        : { name: '', description: '', price: 0, stock_quantity: 0, category_id: null, image_url: null };
});
async function upload(f) {
    const ext = f.name.split('.').pop() || 'jpg';
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, f, { contentType: f.type });
    if (error)
        throw error;
    return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
async function save() {
    const { valid } = await formRef.value.validate();
    if (!valid)
        return;
    saving.value = true;
    try {
        const image_url = file.value ? await upload(file.value) : form.value.image_url;
        const payload = {
            name: form.value.name.trim(),
            description: form.value.description,
            price: Number(form.value.price),
            stock_quantity: Number(form.value.stock_quantity),
            category_id: form.value.category_id,
            image_url,
        };
        const { error } = props.product
            ? await supabase.from('products').update(payload).eq('id', props.product.id)
            : await supabase.from('products').insert({ ...payload, slug: `${slugify(payload.name)}-${Date.now().toString(36)}` });
        if (error)
            throw error;
        notify(props.product ? 'Bag updated.' : 'Bag added.');
        emit('saved');
        emit('update:modelValue', false);
    }
    catch (e) {
        notify('Could not save the bag. Check the fields and try again.', 'error');
        console.error(e);
    }
    finally {
        saving.value = false;
    }
}
</script>

<template>
  <v-dialog :model-value="modelValue" max-width="560" scrollable @update:model-value="emit('update:modelValue', $event)">
    <v-card>
      <v-card-title class="pa-5">{{ product ? 'Edit bag' : 'Add new bag' }}</v-card-title>
      <v-card-text>
        <v-form ref="formRef" @submit.prevent="save">
          <v-img v-if="preview" :src="preview" height="160" cover class="rounded mb-3" />
          <v-file-input v-model="file" label="Photo" accept="image/*" prepend-icon="" prepend-inner-icon="mdi-camera-outline" show-size />
          <v-text-field v-model="form.name" label="Name" :rules="[(v) => !!v?.trim() || 'Name is required']" />
          <v-select v-model="form.category_id" :items="categories" item-title="name" item-value="id" label="Category" clearable />
          <v-row dense>
            <v-col cols="6"><v-text-field v-model.number="form.price" label="Price (USD)" type="number" min="0" step="0.01" :rules="[(v) => v >= 0 || 'Must be 0 or more']" /></v-col>
            <v-col cols="6"><v-text-field v-model.number="form.stock_quantity" label="Stock" type="number" min="0" :rules="[(v) => (Number.isInteger(v) && v >= 0) || 'Whole number, 0 or more']" /></v-col>
          </v-row>
          <v-textarea v-model="form.description" label="Description" rows="3" auto-grow />
        </v-form>
      </v-card-text>
      <v-card-actions class="pa-5 pt-0">
        <v-spacer />
        <v-btn variant="text" @click="emit('update:modelValue', false)">Cancel</v-btn>
        <v-btn color="primary" variant="flat" :loading="saving" @click="save">Save bag</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
