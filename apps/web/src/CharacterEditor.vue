<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import { CharacterInput, presets } from '../../../packages/contracts/src/index.ts'
import { hub, save } from './platform'
import WorldArt from './WorldArt.vue'
import PixelAvatar from './PixelAvatar.vue'
import HubIcon from './HubIcon.vue'

const emit = defineEmits<{ done: [] }>()
const original = hub.character
const name = ref(original?.displayName ?? '')
const preset = ref(original ? presets.findIndex(p => p.outfit.topId === original.appearance.outfit.topId) : 0)
const count = computed(() => [...name.value.trim().normalize('NFC')].length)
const invalid = computed(() => !CharacterInput.shape.displayName.safeParse(name.value).success)
const touched = ref(false)
const changedElsewhere = computed(() => hub.character && original?.revision !== hub.character.revision)
const nameInput = useTemplateRef('nameInput')

function cancel() {
  if (hub.character && !hub.busy) {
    hub.error = ''
    emit('done')
  }
}
async function submit() {
  if (hub.busy) return
  touched.value = true
  if (invalid.value) return nameInput.value?.focus()
  if (await save(name.value.trim().normalize('NFC'), preset.value, hub.character?.revision)) emit('done')
}
</script>

<template>
  <section class="panel editor split" @keydown.esc="cancel">
    <div class="stage">
      <WorldArt scene="preview" />
      <PixelAvatar class="model" :top="presets[preset].outfit.topId" />
      <bdi>{{ name.trim() || 'ตัวอย่างตัวละคร' }}</bdi>
    </div>
    <form class="pad" novalidate @submit.prevent="submit">
      <small>CHARACTER</small>
      <h1>{{ original ? 'แก้ไขตัวละคร' : 'สร้างตัวละคร' }}</h1>
      <label class="row" for="player-name">ชื่อตัวละคร <span>{{ count }} / 24</span></label>
      <input id="player-name" ref="nameInput" v-model="name" data-testid="name" autocomplete="off"
        placeholder="ตั้งชื่อที่เพื่อนจะเห็น" :disabled="hub.busy" required
        :aria-invalid="touched && invalid" aria-describedby="name-info" @blur="touched = true" />
      <p id="name-info" :class="{ warning: touched && invalid }" aria-live="polite"
        :data-testid="touched && invalid && !hub.error ? 'error' : undefined">
        {{ touched && invalid ? 'ใช้ชื่อ 1–24 ตัวอักษร โดยไม่มีอักขระควบคุม' : 'นับรวมสระและวรรณยุกต์' }}
      </p>
      <fieldset :disabled="hub.busy">
        <legend>เลือกชุด</legend>
        <div class="actions">
          <button v-for="(p, i) in presets" :key="p.outfit.topId" type="button" :data-testid="'preset-' + i"
            class="preset" :aria-pressed="preset === i" @click="preset = i">
            <PixelAvatar :top="p.outfit.topId" />
            {{ p.outfit.topId === 'top-teal' ? 'เขียวอมฟ้า' : 'แดงปะการัง' }}
            <HubIcon v-if="preset === i" name="check" />
          </button>
        </div>
      </fieldset>
      <p v-if="changedElsewhere && hub.character" class="notice">
        ฉบับล่าสุด #{{ hub.character.revision }} · <bdi>{{ hub.character.displayName }}</bdi> ·
        {{ hub.character.appearance.outfit.topId === 'top-teal' ? 'เขียวอมฟ้า' : 'แดงปะการัง' }}
        เลือกยกเลิกเพื่อใช้ฉบับนี้ หรือบันทึกร่างอีกครั้งเพื่อแทนที่
      </p>
      <div class="actions">
        <button v-if="hub.character" type="button" data-testid="cancel" :disabled="hub.busy" @click="cancel">ยกเลิก</button>
        <button class="primary expand" data-testid="save" :disabled="hub.busy">
          {{ changedElsewhere ? 'บันทึกแทนที่' : 'บันทึกตัวละคร' }} <HubIcon name="arrow"/>
        </button>
      </div>
    </form>
  </section>
</template>
