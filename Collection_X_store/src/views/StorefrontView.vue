<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { supabase } from '@/lib/supabase';
import { formatPrice, stockStatus } from '@/lib/format';
import InquiryDialog from '@/components/InquiryDialog.vue';
import { useDisplay } from 'vuetify'
const route = useRoute();
const products = ref([]);
const categories = ref([]);
const loading = ref(true);
const error = ref('');
const search = ref('');
const category = ref('all');
const selected = ref(null);
const dialog = ref(false);
const { mobile } = useDisplay()
const banners = [
  { src: '/banners/banner1.jpg', alt: 'New arrivals' },
  { src: '/banners/banner2.jpg', alt: 'Best sellers' },
  { src: '/banners/banner3.jpg', alt: 'Travel collection' },
  { src: '/banners/banner4.jpg', alt: 'Summer sale' },
]
onMounted(async () => {
    const [p, c] = await Promise.all([
        supabase.from('products').select('*, categories(name, slug)').order('created_at', { ascending: false }),
        supabase.from('categories').select('*').order('name'),
    ]);
    if (p.error || c.error)
        error.value = 'Could not load the catalog. Please refresh and try again.';
    products.value = p.data ?? [];
    categories.value = c.data ?? [];
    loading.value = false;
});
const filtered = computed(() => {
    const q = (search.value ?? '').trim().toLowerCase();
    return products.value.filter((b) => (category.value === 'all' || b.categories?.slug === category.value) &&
        (!q || b.name.toLowerCase().includes(q) || (b.description ?? '').toLowerCase().includes(q)));
});
function open(b) { selected.value = b; dialog.value = true; }
const contact = {
  phone: '+855 12 345 678',
  email: 'hello@collectionx.com',
  address: 'Phnom Penh, Cambodia',
}
const socials = [
  { icon: 'fa-brands fa-tiktok', label: 'TikTok', url: 'https://www.tiktok.com/@yourshop' },
  { icon: 'fa-brands fa-telegram', label: 'Telegram', url: 'https://t.me/yourshop' },
  { icon: 'fa-brands fa-facebook-f', label: 'Facebook', url: 'https://facebook.com/yourshop' },
  { icon: 'fa-brands fa-instagram', label: 'Instagram', url: 'https://instagram.com/yourshop' },
]
const year = new Date().getFullYear()
</script>

<template>
  <v-app-bar flat color="#26262A" border="b">
  <v-container class="py-0" style="max-width: 1400px; width: 100%">
    <v-row align="center" no-gutters>
      <!-- Left: logo + name -->
      <v-col cols="auto" class="d-flex align-center">
        <v-img src="/Logo_png.png" alt="Collection X" height="36" width="120" contain />
      </v-col>

      <!-- Middle: search (hidden on phones) -->
      <v-col class="d-none d-sm-flex justify-end px-4">
        <v-text-field
          v-model="search" placeholder="Search bags" prepend-inner-icon="mdi-magnify"
          hide-details clearable style="width: 100%; max-width: 520px"
        />
      </v-col>

      <!-- Right: admin button -->
      <v-col cols="auto" class="ml-auto">
        <v-btn icon="mdi-shield-account-outline" to="/admin" variant="text" aria-label="Admin" />
      </v-col>
    </v-row>
  </v-container>
</v-app-bar>

  <v-main>
    <v-container style="max-width: 1400px">
      <v-carousel
        cycle
        :interval="4000"
        :height="mobile ? 180 : 380"
        hide-delimiter-background
        show-arrows="hover"
        class="mb-4 rounded-lg"
      >
        <v-carousel-item
          v-for="(b, i) in banners"
          :key="i"
          :src="b.src"
          :alt="b.alt"
          cover
        />
      </v-carousel>
      <v-alert v-if="route.query.denied" type="warning" variant="tonal" class="mb-4" closable>
        That account does not have store manager access.
      </v-alert>

      <v-text-field
        v-model="search" placeholder="Search bags" prepend-inner-icon="mdi-magnify"
        hide-details clearable class="d-sm-none mb-3"
      />

      <v-chip-group v-model="category" mandatory selected-class="bg-primary" class="mb-4">
        <v-chip value="all" filter>All Bags</v-chip>
        <v-chip v-for="c in categories" :key="c.id" :value="c.slug" filter>{{ c.name }}</v-chip>
      </v-chip-group>

      <v-alert v-if="error" type="error" variant="tonal">{{ error }}</v-alert>

      <v-row v-if="loading">
        <v-col v-for="n in 8" :key="n" cols="12" sm="6" md="4" lg="3">
          <v-skeleton-loader type="image, article, actions" />
        </v-col>
      </v-row>

      <v-row v-else-if="filtered.length">
        <v-col v-for="b in filtered" :key="b.id" cols="12" sm="6" md="4" lg="3">
          <v-card class="h-100 d-flex flex-column" hover @click="open(b)">
            <v-img :src="b.image_url ?? ''" aspect-ratio="1" cover class="bg-grey-lighten-3">
              <template #placeholder>
                <div class="d-flex fill-height align-center justify-center">
                  <v-icon icon="mdi-bag-personal-outline" size="48" color="secondary" />
                </div>
              </template>
              <v-chip
                :color="stockStatus(b.stock_quantity).color" size="small" class="ma-2"
                :prepend-icon="stockStatus(b.stock_quantity).icon" variant="flat"
              >{{ stockStatus(b.stock_quantity).label }}</v-chip>
            </v-img>
            <v-card-item>
              <v-card-title class="text-wrap text-body-1 font-weight-bold">{{ b.name }}</v-card-title>
              <v-card-subtitle class="pt-1">
                <v-chip v-if="b.categories" size="x-small" label>{{ b.categories.name }}</v-chip>
              </v-card-subtitle>
            </v-card-item>
            <v-card-text class="text-h6 pt-0">{{ formatPrice(b.price) }}</v-card-text>
            <v-spacer />
            <v-card-actions class="px-4 pb-4">
              <v-btn block color="primary" variant="flat" @click.stop="open(b)">Inquire Now</v-btn>
            </v-card-actions>
          </v-card>
        </v-col>
      </v-row>

      <div v-else class="text-center text-medium-emphasis py-16">
        <v-icon icon="mdi-bag-suitcase-off-outline" size="48" class="mb-2" />
        <div>No bags match your search. Try another category or clear the search.</div>
      </div>
    </v-container>

    <InquiryDialog v-model="dialog" :product="selected" />
  </v-main>
  <v-footer class="pa-0" color="#26262A" style="color: #fff">
  <v-container style="max-width: 1400px" class="py-10">
    <v-row>
      <v-col cols="12" md="4">
        <v-img src="/Logo_png.png" alt="Collection X" height="40" width="140" contain class="mb-3" />
        <p class="text-body-2" style="opacity: .75">Quality bags for every day and every journey.</p>
      </v-col>

      <v-col cols="12" sm="6" md="4">
        <div class="text-subtitle-1 font-weight-bold mb-2">About us</div>
        <p class="text-body-2" style="opacity: .75">
          Collection X brings you carefully chosen totes, crossbody bags, backpacks and travel bags.
          Message us to ask about stock, prices or special orders.
        </p>
      </v-col>

      <v-col cols="12" sm="6" md="4">
        <div class="text-subtitle-1 font-weight-bold mb-2">Contact</div>
        <div class="text-body-2 mb-1">
          <v-icon icon="mdi-phone-outline" size="18" class="mr-2" />
          <a :href="`tel:${contact.phone.replace(/\s/g, '')}`" class="footer-link">{{ contact.phone }}</a>
        </div>
        <div class="text-body-2 mb-1">
          <v-icon icon="mdi-email-outline" size="18" class="mr-2" />
          <a :href="`mailto:${contact.email}`" class="footer-link">{{ contact.email }}</a>
        </div>
        <div class="text-body-2 mb-3">
          <v-icon icon="mdi-map-marker-outline" size="18" class="mr-2" />{{ contact.address }}
        </div>
        <div class="d-flex ga-2">
          <v-btn
            v-for="s in socials" :key="s.label" :href="s.url" target="_blank" rel="noopener"
            :aria-label="s.label" icon variant="outlined" size="small" color="white"
          >
            <i :class="s.icon" style="font-size: 16px"></i>
          </v-btn>
        </div>
      </v-col>
    </v-row>

    <v-divider class="my-6" style="border-color: rgba(255,255,255,.15)" />
    <div class="text-caption text-center" style="opacity: .6">
      © {{ year }} Collection X. All rights reserved.
    </div>
  </v-container>
</v-footer>
</template>

<style scoped>
.footer-link { color: inherit; text-decoration: none; }
.footer-link:hover { text-decoration: underline; }
</style>