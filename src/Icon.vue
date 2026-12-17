<script setup>
defineProps({ name: String })
const paths = {
  all: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  tools: 'M3 7h18v13H3z M8 7V4h8v3 M3 12h18 M10 12v2h4v-2',
  media: 'M3 5h18v14H3z M10 9l5 3-5 3z',
  system: 'M3 7h4m4 0h10M3 17h10m4 0h4 M7 5h4v4H7z M13 15h4v4h-4z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6',
  right: 'M9 6l6 6-6 6',
  link: 'M14 4h6v6m0-6L9 15 M10 5H4v15h15v-6',
  close: 'M6 6l12 12M18 6 6 18',
  localsend: 'M4 9h15l-5-5M20 15H5l5 5',
  misatv: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2 M10 9l5 3-5 3z',
  powertoys: 'M13 2L4 14h7l-1 8 10-13h-8z',
  sharex: 'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5 M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  shizuku: 'M12 2l8 3v7q0 6-8 10-8-4-8-10V5z M9 12l2 2 4-5',
  subtitle: 'M3 4h18v16H3z M6 12h2m3 0h7M6 16h7m3 0h2',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l4 2'
}
</script>
<template>
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"
    stroke-linejoin="round" stroke-linecap="round"><path :d="paths[name] || paths.all" /></svg>
</template>
