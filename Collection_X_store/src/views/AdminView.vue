<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { supabase } from '@/lib/supabase';
import { formatPrice, stockStatus } from '@/lib/format';
import { useSnack } from '@/composables/useSnack';
import { isAdmin } from '@/router';
import AdminLogin from '@/components/AdminLogin.vue';
import ProductFormDialog from '@/components/ProductFormDialog.vue';
const router = useRouter();
const { notify } = useSnack();
const authed = ref(false);
const checking = ref(true);
const tab = ref('stock');
const search = ref('');
const products = ref([]);
const categories = ref([]);
const inquiries = ref([]);
const formOpen = ref(false);
const editing = ref(null);
const deleting = ref(null);
const productHeaders = [
    { title: '', key: 'image_url', sortable: false, width: 72 },
    { title: 'Name', key: 'name' },
    { title: 'Category', key: 'categories.name' },
    { title: 'Price', key: 'price', width: 150 },
    { title: 'Stock', key: 'stock_quantity', width: 300 },
    { title: '', key: 'actions', sortable: false, align: 'end' },
];
const inquiryHeaders = [
    { title: 'Date', key: 'created_at' },
    { title: 'Bag', key: 'products.name' },
    { title: 'Customer', key: 'customer_name' },
    { title: 'Contact', key: 'customer_contact' },
    { title: 'Qty', key: 'quantity', width: 70 },
    { title: 'Message', key: 'message', sortable: false },
    { title: 'Status', key: 'status', width: 140 },
];
const newCount = computed(() => inquiries.value.filter((i) => i.status === 'new').length);
async function load() {
    const [p, c, i] = await Promise.all([
        supabase.from('products').select('*, categories(name, slug)').order('name'),
        supabase.from('categories').select('*').order('name'),
        supabase.from('inquiries').select('*, products(name)').order('created_at', { ascending: false }),
    ]);
    products.value = p.data ?? [];
    categories.value = c.data ?? [];
    inquiries.value = i.data ?? [];
}
async function init() {
    authed.value = await isAdmin();
    checking.value = false;
    if (authed.value)
        await load();
    else
        await supabase.auth.signOut();
}
onMounted(init);
async function signOut() {
    await supabase.auth.signOut();
    authed.value = false;
    router.push('/');
}
async function setStock(p, qty) {
    const next = Math.max(0, Math.floor(Number(qty)) || 0);
    const prev = p.stock_quantity;
    p.stock_quantity = next;
    const { error } = await supabase.from('products').update({ stock_quantity: next }).eq('id', p.id);
    if (error) {
        p.stock_quantity = prev;
        notify('Could not update stock.', 'error');
    }
    else
        notify(`Stock for ${p.name} set to ${next}.`);
}
async function setPrice(p, price) {
    const next = Math.max(0, Number(price) || 0);
    const prev = p.price;
    p.price = next;
    const { error } = await supabase.from('products').update({ price: next }).eq('id', p.id);
    if (error) {
        p.price = prev;
        notify('Could not update price.', 'error');
    }
    else
        notify(`Price for ${p.name} set to ${formatPrice(next)}.`);
}
async function confirmDelete() {
    if (!deleting.value)
        return;
    const { error } = await supabase.from('products').delete().eq('id', deleting.value.id);
    if (error)
        notify('Could not delete the bag.', 'error');
    else {
        notify('Bag deleted.');
        await load();
    }
    deleting.value = null;
}
async function toggleStatus(i) {
    const next = i.status === 'new' ? 'replied' : 'new';
    const { error } = await supabase.from('inquiries').update({ status: next }).eq('id', i.id);
    if (error)
        notify('Could not update status.', 'error');
    else {
        i.status = next;
        notify(`Marked as ${next}.`);
    }
}
const openForm = (p) => { editing.value = p; formOpen.value = true; };
const fmtDate = (d) => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const inputVal = (e) => +e.target.value;
</script>

<template>
  <v-main v-if="checking" class="d-flex align-center justify-center"><v-progress-circular indeterminate color="primary" /></v-main>

  <AdminLogin v-else-if="!authed" @signed-in="init" />

  <template v-else>
    <v-app-bar flat color="surface" border="b">
      <v-toolbar-title class="font-weight-bold">Stock dashboard</v-toolbar-title>
      <v-btn to="/" prepend-icon="mdi-storefront-outline" variant="text">View shop</v-btn>
      <v-btn prepend-icon="mdi-logout" variant="text" @click="signOut">Sign out</v-btn>
    </v-app-bar>

    <v-main>
      <v-container style="max-width: 1400px">
        <v-tabs v-model="tab" color="primary" class="mb-4">
          <v-tab value="stock" prepend-icon="mdi-bag-personal-outline">Bags</v-tab>
          <v-tab value="inquiries" prepend-icon="mdi-email-outline">
            Inquiries
            <v-badge v-if="newCount" :content="newCount" color="error" inline />
          </v-tab>
        </v-tabs>

        <v-window v-model="tab">
          <v-window-item value="stock">
            <v-card>
              <v-card-text class="d-flex flex-wrap ga-3 align-center">
                <v-text-field v-model="search" placeholder="Search bags" prepend-inner-icon="mdi-magnify" hide-details clearable max-width="360" />
                <v-spacer />
                <v-btn color="primary" variant="flat" prepend-icon="mdi-plus" @click="openForm(null)">Add new bag</v-btn>
              </v-card-text>
              <v-data-table :headers="productHeaders" :items="products" :search="search" item-value="id" hover>
                <template #[`item.image_url`]="{ item }">
                  <v-avatar rounded="lg" size="48" color="grey-lighten-3">
                    <v-img v-if="item.image_url" :src="item.image_url" cover />
                    <v-icon v-else icon="mdi-bag-personal-outline" />
                  </v-avatar>
                </template>
                <template #[`item.categories.name`]="{ item }">
                  <v-chip v-if="item.categories" size="small" label>{{ item.categories.name }}</v-chip>
                </template>
                <template #[`item.price`]="{ item }">
                  <v-text-field
                    :model-value="item.price" type="number" min="0" step="0.01" prefix="$" hide-details density="compact"
                    style="min-width: 110px" @change="(e) => setPrice(item, inputVal(e))"
                  />
                </template>
                <template #[`item.stock_quantity`]="{ item }">
                  <div class="d-flex align-center ga-1">
                    <v-btn icon="mdi-minus" size="small" variant="tonal" :disabled="item.stock_quantity <= 0" aria-label="Decrease stock" @click="setStock(item, item.stock_quantity - 1)" />
                    <v-text-field
                      :model-value="item.stock_quantity" type="number" min="0" hide-details density="compact"
                      style="width: 76px" @change="(e) => setStock(item, inputVal(e))"
                    />
                    <v-btn icon="mdi-plus" size="small" variant="tonal" aria-label="Increase stock" @click="setStock(item, item.stock_quantity + 1)" />
                    <v-chip :color="stockStatus(item.stock_quantity).color" size="x-small" variant="tonal" class="ml-1">{{ stockStatus(item.stock_quantity).label }}</v-chip>
                  </div>
                </template>
                <template #[`item.actions`]="{ item }">
                  <v-btn icon="mdi-pencil-outline" variant="text" size="small" aria-label="Edit" @click="openForm(item)" />
                  <v-btn icon="mdi-delete-outline" variant="text" size="small" color="error" aria-label="Delete" @click="deleting = item" />
                </template>
                <template #no-data>No bags yet. Use “Add new bag” to create the first one.</template>
              </v-data-table>
            </v-card>
          </v-window-item>

          <v-window-item value="inquiries">
            <v-card>
              <v-data-table :headers="inquiryHeaders" :items="inquiries" :sort-by="[{ key: 'created_at', order: 'desc' }]" hover>
                <template #[`item.created_at`]="{ item }">{{ fmtDate(item.created_at) }}</template>
                <template #[`item.products.name`]="{ item }">{{ item.products?.name ?? 'Deleted bag' }}</template>
                <template #[`item.message`]="{ item }"><div style="max-width: 320px" class="text-truncate" :title="item.message ?? ''">{{ item.message }}</div></template>
                <template #[`item.status`]="{ item }">
                  <v-chip :color="item.status === 'new' ? 'warning' : 'success'" size="small" variant="flat" style="cursor: pointer" @click="toggleStatus(item)">
                    {{ item.status === 'new' ? 'New' : 'Replied' }}
                  </v-chip>
                </template>
                <template #no-data>No inquiries yet.</template>
              </v-data-table>
            </v-card>
          </v-window-item>
        </v-window>
      </v-container>

      <ProductFormDialog v-model="formOpen" :product="editing" :categories="categories" @saved="load" />

      <v-dialog :model-value="!!deleting" max-width="420" @update:model-value="deleting = null">
        <v-card class="pa-2">
          <v-card-title>Delete this bag?</v-card-title>
          <v-card-text>“{{ deleting?.name }}” will be removed from the shop. Existing inquiries are kept.</v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn variant="text" @click="deleting = null">Cancel</v-btn>
            <v-btn color="error" variant="flat" @click="confirmDelete">Delete bag</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </v-main>
  </template>
</template>
