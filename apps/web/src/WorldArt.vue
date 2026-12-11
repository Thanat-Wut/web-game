<script setup lang="ts">
import PixelAvatar from './PixelAvatar.vue'
import { useId } from 'vue'

defineProps<{ scene: 'home' | 'game' | 'preview' }>()
const id = useId()
const foreground = [[3, 96, 2.3], [25, 114, 1.4], [43, 123, 1.1], [63, 132, .9],
  [269, 122, 1.3], [288, 101, 1.7], [308, 83, 2.5]]
</script>

<template>
  <svg aria-hidden="true" class="world" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient :id="id+'sky'" x2="0%" y2="100%">
        <stop stop-color="#211b56"/><stop offset=".28" stop-color="#6154cf"/>
        <stop offset=".48" stop-color="#d270cf"/><stop offset=".65" stop-color="#ffab80"/>
        <stop offset="1" stop-color="#563697"/>
      </linearGradient>
      <linearGradient :id="id+'sun'" x2="0%" y2="100%">
        <stop stop-color="#fff6c0"/><stop offset="1" stop-color="#ff9575"/>
      </linearGradient>
      <radialGradient :id="id+'glow'">
        <stop stop-color="#ffb085" stop-opacity=".86"/><stop offset="1" stop-color="#f7799d" stop-opacity="0"/>
      </radialGradient>
      <path :id="id+'pine'" d="M-1 0h2v4h2v4h2v2H3v3h2v3h2v2H4v2h2v3h2v3h2v2H2v8h-4v-8h-8v-2h2v-3h2v-3h2v-2h-3v-2h2v-3h2v-3h-2V8h2V4h2z"/>
      <path :id="id+'star'" d="M-1-4h2v3h3v2H1v3h-2V1h-3v-2h3z"/>
    </defs>
    <path :fill="'url(#'+id+'sky)'" d="M0 0h320v200H0z"/>
    <circle cx="176" cy="98" r="104" :fill="'url(#'+id+'glow)'"/>
    <circle cx="176" cy="98" r="44" :fill="'url(#'+id+'sun)'"/>
    <g shape-rendering="crispEdges">
      <g fill="#ffc393"><path d="M123 92h101v1H123zm0 6h100v2H123zm0 8h100v3H123zm0 9h100v3H123z"/></g>
      <g fill="#fffadd">
        <path v-for="n in 62" :key="n" :transform="'translate('+(n*107%317)+' '+(n*n*7%79)+')'" d="M0 0h1v1H0z" :opacity="n%3 ? .55 : .9"/>
        <use :href="'#'+id+'star'" x="104" y="39"/><use :href="'#'+id+'star'" x="262" y="61"/>
        <use :href="'#'+id+'star'" x="210" y="17"/>
        <path d="M139 28h5v-2h5v-2h5v-2h5v-1h4v2h-4v2h-5v2h-5v2h-5v2h-5z"/>
      </g>
      <path fill="#ffb6c5" opacity=".7" d="M0 84h51v-6h15v-4h16v4h10v4h9v4h23v3H0zm224-14h12v-4h13v-4h5v-4h8v-4h10v4h6v4h17v-8h25v20h-96zM76 63h12v-3h9v-3h8v4h15v3H76z"/>
      <path fill="#b46bbe" d="M0 135v-29h78v-5h20v5h13v6h10v5h17v4h18v5h12v-6h9v-4h6v-4h9v4h8v4h7v-10h8v-6h7v-6h11v7h17v7h70v28z"/>
      <path fill="#7753af" d="M0 83h32v6h10v5h20v-5h6v-5h7v-5h6v-6h9v6h7v5h6v7h6v6h7v6h6v6h6v9h7v5h9v4h9v6h20v7H0zm200 51v-9h16v-7h7v-7h8v-7h7v-7h7v-7h6v-6h8v-8h7v-7h7v6h7v6h7v6h12v-8h21v63z"/>
      <path fill="#e1a0da" d="M68 84h7v-5h6v-6h9v6h7v5h6v7h6v6h-7v-4h-5v-4h-5v-5h-5v-4h-5v5h-7v5h-7zm183 0h8v-8h7v-7h7v6h7v6h7v6h-8v-4h-6v-5h-5v5h-5v6h-6v4h-6z"/>
      <path fill="#483b94" d="M0 90h33v8h20v4h14v6h6v8h11v-4h12v-7h7v7h8v6h8v6h10v6h12v4h20v6h18v-4h18v-4h19v-7h11v-7h15v-5h14v-7h8v-5h12v-5h15v-5h29v87H0z"/>
      <path fill="#8f70dc" d="M88 141h175v35H88z"/>
      <path fill="#f1acdd" d="M143 141h61v1h-61zm13 3h33v2h-33zm-9 4h39v1h-39zm23 4h27v1h-27zm-12 4h29v2h-29z"/>
      <g fill="#302870">
        <use v-for="n in 28" :key="n" :href="'#'+id+'pine'" :x="n*12" :y="111 + (n*17%12) + (14-Math.abs(14-n))*1.3"/>
      </g>
      <g fill="#181a47">
        <use v-for="[x,y,s] in foreground" :key="x" :href="'#'+id+'pine'" :transform="'translate('+x+' '+y+') scale('+s+')'"/>
        <path d="M0 147h36v5h25v5h28v7h24v5h84v-9h32v-5h35v-7h21v-5h35v57H0z"/>
      </g>
      <path fill="#100f29" d="M57 157h204v43H57z"/>
      <path fill="#3a2b63" d="M48 162h225v7h-13v8h-17v6h-15v-8h-21v-5h-12v8h-17v-4h-19v10h-17v-8h-14v-4h-15v6H98v-7H86v11H66v-10H48z"/>
      <path fill="#217a8b" d="M43 157h232v7h-13v5h-9v-4h-24v2h-15v-4h-40v4h-14v-3h-38v5h-13v-4H85v4H73v-4H43z"/>
      <path fill="#69edd2" d="M46 156h29v-5h3v4h5v-6h2v6h20v-2h3v3h109v-2h12v-5h3v5h5v-7h3v8h35v3H46z"/>
      <g v-if="scene === 'home'">
        <PixelAvatar x="105" y="99" width="48" height="59" top="top-teal"/>
        <PixelAvatar transform="translate(217 0) scale(-1 1)" y="105" width="43" height="53" top="top-coral"/>
        <path fill="#fe7087" stroke="#291c47" stroke-width="2" d="M158 92h-3v-3h-3v-3h-3v-6h3v-3h5v3h3v-3h5v3h3v6h-3v3h-3v3z"/>
      </g>
      <g v-else-if="scene === 'game'" transform="translate(164 108) scale(.66) rotate(-16)">
        <circle r="46" fill="#151337"/><circle cy="-2" r="40" fill="#494085"/>
        <circle cx="4" cy="4" r="36" fill="#262351"/>
        <path fill="#151337" d="M-14-53h28v14h-28z"/><path fill="#fff2b6" d="M-3-53v-9h6v-5h10v4H7v6H3v4z"/>
        <path fill="#ffc454" d="m19-66-16-9 12 1 1-15 6 13 16-9-8 14 13 8-15 1-1 13z"/>
        <path fill="#a592ff" d="M-33-13h5v-8h6v-4h8v5h-6v5h-6v6h-7z"/>
        <path fill="#ffda80" d="M-11-5h8v16h-8zm22 0h8v16h-8z"/>
      </g>
    </g>
  </svg>
</template>
