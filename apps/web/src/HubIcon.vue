<script setup lang="ts">
const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  exit: 'M10 4H4v16h6m4-13 5 5-5 5m-6-5h11',
  login: 'M14 4h6v16h-6M9 7l5 5-5 5M3 12h11',
  pen: 'm4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1zM14 6l4 4',
  plus: 'M4 12h16M12 4v16',
  copy: 'M9 9h11v12H9zM15 5V3H4v12h1',
  users: 'M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m-2-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0m4-3a4 4 0 0 1 0 7m1 3q3 1 3 6',
  check: 'm4 12 5 5L20 6',
  lock: 'M5 10h14v11H5zm3 0V7a4 4 0 1 1 8 0v3m-4 5v2',
  screen: 'M3 4h18v13H3zM8 21h8m-4-4v4',
  crown: 'M5 17 3 6l5 4 4-6 4 6 5-4-2 11zM6 20h12',
  close: 'M5 5l14 14M5 19 19 5',
}
defineProps<{ name: keyof typeof paths }>()
</script>

<template>
  <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path :d="paths[name]" />
  </svg>
</template>
