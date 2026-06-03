<script setup>
import { ref } from 'vue';
import CascadeFilter from './components/CascadeFilter.vue';
import { venueTree } from './data/venues.js';
import { shopCategories } from './data/categories.js';

const venues = ref([]);
const categories = ref([]);
</script>

<template>
  <div class="page">
    <h2>Venue / Category Filters</h2>
    <div class="filters">
      <CascadeFilter
        v-model="venues"
        :data="venueTree"
        :grid-columns="2"
        placeholder="Select venue / floor"
      />
      <CascadeFilter
        v-model="categories"
        :data="shopCategories"
        :prefix-chip-with-parent="false"
        placeholder="Select category"
      />
    </div>
    <pre class="state">venues     = {{ JSON.stringify(venues) }}
categories = {{ JSON.stringify(categories) }}</pre>
  </div>
</template>

<style>
body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f7fa; }
.page { padding: 48px; }
.page h2 { margin: 0 0 16px; color: #303133; }
.filters { display: flex; gap: 16px; align-items: flex-start; }
.state { margin-top: 24px; padding: 12px 16px; background: #fff; border: 1px solid #e4e7ed; border-radius: 6px; max-width: 640px; color: #606266; font-size: 13px; white-space: pre-wrap; }
</style>
