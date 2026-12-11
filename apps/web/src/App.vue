<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { hub, init, login, logout, create, join, setReady, leave } from './platform'
import HubIcon from './HubIcon.vue'
import PixelAvatar from './PixelAvatar.vue'
import WorldArt from './WorldArt.vue'
import CharacterEditor from './CharacterEditor.vue'
import './style.css'

const editing = ref(false)
const invite = ref('')
const copyStatus = ref('')
const main = useTemplateRef('main')
const editButton = useTemplateRef('editButton')
const game = computed(() => hub.lobby ? hub.games.find(g => g.gameId === hub.lobby?.gameId) : hub.games[0])
const me = computed(() => hub.lobby?.members.find(m => m.playerId === hub.selfPlayerId))
const screen = computed(() => !hub.initialized ? 'loading' : !hub.loggedIn ? 'home' :
  hub.lobby ? 'lobby' : !hub.character || editing.value ? 'character' : 'library')

onMounted(() => { void init() })
watch(screen, (value, previous) => {
  if (value === 'home') editing.value = false
  if (value === 'home' || value === 'lobby') invite.value = ''
  copyStatus.value = ''
  nextTick(() => {
    if (previous === 'character' && value === 'library') editButton.value?.focus()
    else main.value?.focus()
  })
})
async function copyCode() {
  const code = hub.roomCode
  if (!code || hub.lobby?.hostPlayerId !== hub.selfPlayerId) return
  try {
    await globalThis.navigator.clipboard.writeText(code)
    copyStatus.value = 'คัดลอกแล้ว'
  } catch {
    copyStatus.value = 'เลือกรหัสแล้วกด Ctrl + C เพื่อคัดลอก'
  }
}
function joinRoom() {
  const code = invite.value.trim().replace(/[a-z]/g, c => c.toUpperCase())
  if (!code) hub.error = 'กรอกรหัสห้อง 10 ตัวที่ได้รับจากเจ้าห้อง'
  else if (!hub.busy) void join(code)
}
</script>

<template>
  <header>
    <div class="row frame">
      <div class="brand">
        <svg width="40" height="36" viewBox="0 0 20 18" aria-hidden="true">
          <path fill="#a890ff" d="M4 2h12v2h2v3h2v9h-5v-2H5v2H0V7h2V4h2z"/>
          <path fill="#131329" d="M5 6h2v2h2v2H7v2H5v-2H3V8h2zm7 3h2v2h-2zm3-3h2v2h-2z"/>
          <path fill="#70f5d4" d="M4 2h12v2H4zm11 4h2v2h-2z"/>
        </svg>
        Multiplayer Game Hub
      </div>
      <div class="actions">
        <span class="local"><HubIcon name="screen"/> ทดสอบเฉพาะเครื่อง</span>
        <button v-if="hub.loggedIn" class="quiet" data-testid="logout" :disabled="hub.busy"
          title="ออกจากระบบแล้วจะเข้าใช้บัญชีทดสอบเดิมไม่ได้" @click="logout()">
          <HubIcon name="exit"/> ออกจากระบบ
        </button>
      </div>
    </div>
  </header>
  <main ref="main" tabindex="-1" class="frame">
    <div v-if="hub.error" data-testid="error" role="alert" class="notice row">
      {{ hub.error }}
      <button v-if="!hub.initialized" :disabled="hub.busy" @click="init()">ลองอีกครั้ง</button>
      <button v-else class="quiet" aria-label="ปิดข้อความ" @click="hub.error = ''"><HubIcon name="close"/></button>
    </div>
    <div v-if="hub.busy || (!hub.initialized && !hub.error)" class="busy" role="status">
      {{ hub.initialized ? 'กำลังยืนยัน…' : 'กำลังโหลดข้อมูล…' }}
    </div>
    <section v-if="screen === 'home'" class="hero panel">
      <WorldArt scene="home"/>
      <div class="hero-copy">
        <small>ONE CHARACTER, MULTIPLE WORLDS</small>
        <h1>ตัวละครเดียว<br/><em>ไปได้หลายโลก</em></h1>
        <p>สร้างตัวละคร เลือกชุดที่ชอบ<br/>แล้วชวนเพื่อนเข้าห้องทดสอบด้วยกัน</p>
        <button class="primary" data-testid="login" :disabled="hub.busy" @click="login()">
          เข้าสู่ระบบทดสอบ <HubIcon name="arrow"/>
        </button>
        <p class="hint">ใช้บัญชีทดสอบในเบราว์เซอร์นี้</p>
      </div>
    </section>
    <CharacterEditor v-else-if="screen === 'character'" @done="editing = false"/>
    <section v-else-if="screen === 'library' && hub.character">
      <small>GAME LIBRARY</small>
      <h1>คลังเกม</h1>
      <div class="library split">
        <article v-if="game" class="panel game">
          <div class="cover"><WorldArt scene="game"/></div>
          <div class="pad">
            <div class="row">
              <h2>{{ game.title }}</h2>
              <span class="local"><HubIcon name="users"/> {{ game.minPlayers }}–{{ game.maxPlayers }} คน</span>
            </div>
            <p>แตะเพื่อนเพื่อส่งต่อก่อนหมดเวลา</p>
            <p v-if="!game.playable" class="unavailable"><HubIcon name="lock"/> ทดสอบห้องเท่านั้น · ยังไม่เปิดให้เล่น</p>
            <button class="primary" data-testid="create" :disabled="hub.busy || !game.lobbyEnabled" @click="create()">
              <HubIcon name="plus"/> สร้างห้อง
            </button>
          </div>
        </article>
        <div v-else class="panel pad">
          <h2>ยังไม่มีเกมในคลัง</h2>
          <button :disabled="hub.busy" @click="init()">โหลดใหม่</button>
        </div>
        <aside>
          <div class="panel pad profile">
            <PixelAvatar :top="hub.character.appearance.outfit.topId"/>
            <div>
              <bdi data-testid="display-name">{{ hub.character.displayName }}</bdi>
              <p><span data-testid="preset-label">{{ hub.character.appearance.outfit.topId === 'top-teal' ? 'เขียวอมฟ้า' : 'แดงปะการัง' }}</span> · ฉบับที่ <span data-testid="revision">{{ hub.character.revision }}</span></p>
            </div>
            <button ref="editButton" data-testid="edit" :disabled="hub.busy" @click="editing = true">
              <HubIcon name="pen"/> แก้ไข
            </button>
          </div>
          <form class="panel pad" @submit.prevent="joinRoom">
            <h2>เข้าห้องเพื่อน</h2>
            <label for="invite">กรอกรหัส 10 ตัวจากเจ้าห้อง</label>
            <input id="invite" v-model="invite" data-testid="code-input" placeholder="รหัสห้อง"
              autocomplete="off" spellcheck="false" :disabled="hub.busy" />
            <button data-testid="join" class="wide" :disabled="!game?.lobbyEnabled || hub.busy">
              <HubIcon name="login"/> เข้าห้อง
            </button>
          </form>
        </aside>
      </div>
    </section>
    <section v-else-if="screen === 'lobby' && hub.lobby">
      <small>LOBBY</small>
      <div class="row title">
        <h1>ห้องทดสอบ · {{ game?.title }}</h1>
        <button data-testid="leave" :disabled="hub.busy" @click="leave()"><HubIcon name="exit"/> ออกจากห้อง</button>
      </div>
      <div class="split">
        <div class="panel pad">
          <div class="row">
            <h2>ผู้เล่นในห้อง</h2>
            <span class="local"><HubIcon name="users"/> {{ hub.lobby.members.length }} / {{ game?.maxPlayers }}</span>
          </div>
          <ol aria-live="polite">
            <li v-for="(member, index) in hub.lobby.members" :key="member.playerId" data-testid="member"
              :data-ready="member.ready" :data-host="member.playerId === hub.lobby.hostPlayerId"
              :data-self="member.playerId === hub.selfPlayerId" :data-top="member.character.appearance.outfit.topId">
              <span>{{ index + 1 }}</span>
              <PixelAvatar :top="member.character.appearance.outfit.topId" />
              <div class="expand">
                <bdi>{{ member.character.displayName }}</bdi>
                <span v-if="member.playerId === hub.selfPlayerId" class="you"> (คุณ)</span>
                <div v-if="member.playerId === hub.lobby.hostPlayerId" class="host"><HubIcon name="crown"/> เจ้าห้อง</div>
              </div>
              <span class="state"><HubIcon v-if="member.ready" name="check"/> {{ member.ready ? 'พร้อม' : 'ยังไม่พร้อม' }}</span>
            </li>
          </ol>
          <p v-if="hub.lobby.members.length === 1">รอเพื่อนเข้าห้องด้วยรหัสเชิญ</p>
        </div>
        <aside class="panel">
          <div class="cover"><WorldArt scene="game"/></div>
          <div class="pad">
            <template v-if="hub.lobby.hostPlayerId === hub.selfPlayerId && hub.roomCode">
              <p>รหัสห้องสำหรับชวนเพื่อน</p>
              <div class="row invite">
                <code data-testid="room-code">{{ hub.roomCode }}</code>
                <button data-testid="copy" aria-label="คัดลอกรหัสห้อง" @click="copyCode"><HubIcon name="copy"/></button>
              </div>
              <p v-if="copyStatus" role="status">{{ copyStatus }}</p>
            </template>
            <div class="actions">
              <button class="primary expand" data-testid="ready" :disabled="hub.busy || !me"
                :aria-pressed="me?.ready" @click="me && setReady(!me.ready)">
                {{ me?.ready ? 'ยกเลิกพร้อม' : 'พร้อม' }}
              </button>
              <button data-testid="start" class="expand" disabled><HubIcon name="lock"/> เริ่มเกม</button>
            </div>
            <p class="unavailable">ทดสอบห้องเท่านั้น · ยังไม่เปิดให้เล่น</p>
          </div>
        </aside>
      </div>
    </section>
  </main>
  <footer class="frame row">
    <span><kbd>Tab</kbd> เลือกเมนู <kbd>Enter</kbd> ยืนยัน</span>
    <span v-if="hub.loggedIn">ออกจากระบบแล้วจะกลับเข้าใช้บัญชีทดสอบเดิมไม่ได้</span>
  </footer>
</template>
