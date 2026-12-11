<script setup lang="ts">
import type { Character } from '../../../packages/contracts/src/index.ts'
defineProps<{ top: Character['appearance']['outfit']['topId'] }>()
</script>

<template>
  <svg viewBox="0 0 26 32" class="avatar" :data-top="top" aria-hidden="true" shape-rendering="crispEdges">
    <g fill="#110f2b">
      <path d="M6 2h3V1h7v1h3v2h3v3h2v8h-2v2h-3v1h2v2h2v6h-3v2h1v3h-8v-4h-1v4H4v-3h1v-2H2v-6h2v-2h2v-2H3v-3H2V8h1V5h3z"/>
      <path fill="#2e2c53" d="M7 3h3V2h6v1h3v2h2v2h2v4h-3V9h-3V7h-2v2h-4v2H7v2H4v-3H3V8h2V6h2z"/>
      <path fill="#50517a" d="M7 4h3V3h5v1h-4v1H8v2H6V6h1zM4 8h2v1H4z"/>
      <path fill="#f8ad71" d="M5 12h3v-1h3v-1h4V8h1v2h3v1h2v4h-2v2H8v-2H5z"/>
      <path fill="#ffd197" d="M10 11h4v-1h3v1h3v4h-2v1h-8z"/>
      <path d="M10 11h2v3h-2zm7 0h2v3h-2zm-4 4h3v1h-3z"/>
      <path fill="#e07b64" d="M7 14h3v1H7zm11 0h3v1h-3z"/>
      <path fill="var(--shade)" d="M7 18h12v1h1v2h2v2h-3v2H6v-2H3v-2h2v-2h2z"/>
      <path fill="var(--shirt)" d="M8 18h10v1h1v1h1v2h-2v2H8v-3H5v-1h2v-1h1z"/>
      <path fill="#f7fcff" d="M10 18h6v1h-6zm6 2h2v1h-2zm-1 1h2v1h-2z"/>
      <path fill="#f8ad71" d="M3 23h2v2H3zm17 0h2v2h-2z"/>
      <path fill="#3e426b" d="M7 25h11v3h-4v-2h-3v2H7z"/>
      <path fill="#e3f0ff" d="M6 28h5v2H5v-1h1zm8 0h5v1h1v1h-6z"/>
    </g>
  </svg>
</template>

<style scoped>
.avatar { --shirt: #2ae2cd; --shade: #13918e; }
.avatar[data-top="top-coral"] { --shirt: #ff766c; --shade: #d63e5f; }
</style>
