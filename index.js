const KEY = 'sumHelper';
const PROMPT = '[Pause the roleplay. Write ONLY a memory summary in {L}, max 400 words, short bullets: current situation, relationships, secrets and who knows them, promises and deadlines, key past events. Merge with the previous summary and drop outdated details. No narration, no HUD, no tags.]\nPrevious summary:\n';
const T = {
  th: { sum: 'สรุป', load: 'โหลดสรุป', clear: 'ลบสรุป', help: 'วิธีใช้', keep: 'เก็บข้อความล่าสุดไว้', auto: 'โหลดให้เองเมื่อขึ้นแชทใหม่',
    h1: 'กดเมื่อแชทเริ่มยาว ตรวจแก้สรุปแล้วกดบันทึก ข้อความเก่าจะถูกซ่อน', h2: 'ใส่สรุปล่าสุดของบอทตัวนี้ลงในแชทปัจจุบัน', h3: 'ลบสรุปของบอทตัวนี้ ใช้ตอนเริ่มเรื่องใหม่',
    note: 'สรุปยังนับเป็น token แต่สั้นกว่าประวัติแชทมาก', wait: 'กำลังสรุป…', saved: 'บันทึกแล้ว', none: 'ยังไม่มีสรุป', nochar: 'เปิดแชทกับบอทก่อน', fail: 'สรุปไม่สำเร็จ ลองอีกครั้ง', ok: 'บันทึก', sure: 'ลบสรุปของบอทตัวนี้?' },
  en: { sum: 'Summarize', load: 'Load summary', clear: 'Delete summary', help: 'How to use', keep: 'Recent messages to keep', auto: 'Load automatically in new chats',
    h1: 'Press when the chat gets long. Check the summary and save. Older messages are hidden.', h2: 'Puts this character’s latest summary into the current chat.', h3: 'Deletes this character’s summary. Use it to start a fresh story.',
    note: 'The summary still uses tokens, but far fewer than the full history.', wait: 'Summarizing…', saved: 'Saved', none: 'No summary yet', nochar: 'Open a character chat first', fail: 'Summary failed. Try again.', ok: 'Save', sure: 'Delete this character’s summary?' },
};
const ctx = () => SillyTavern.getContext();
function cfg() {
  const s = ctx().extensionSettings;
  return (s[KEY] ??= { lang: 'th', keep: 10, auto: true, saved: {} });
}
const t = (k) => T[cfg().lang][k];
const charKey = () => ctx().characters[ctx().characterId]?.avatar;

function inject() {
  const c = ctx();
  const s = c.chatMetadata[KEY];
  c.setExtensionPrompt(KEY, s ? `[Story memory]\n${s}` : '', 1, 4, false, 0);
}
async function setChat(text) {
  ctx().chatMetadata[KEY] = text;
  await ctx().saveMetadata();
  inject();
}

let busy = false;
async function summarize() {
  if (!charKey()) return toastr.warning(t('nochar'));
  if (busy) return;
  busy = true;
  const id = ctx().chatId;
  try {
    toastr.info(t('wait'));
    const c = ctx();
    const lang = cfg().lang === 'th' ? 'Thai' : 'English';
    const draft = await c.generateQuietPrompt({ quietPrompt: PROMPT.replace('{L}', lang) + (c.chatMetadata[KEY] || '-') });
    if (!draft?.trim()) return toastr.error(t('fail'));
    const text = await c.callGenericPopup(t('sum'), c.POPUP_TYPE.INPUT, draft.trim(), { rows: 15, okButton: t('ok'), wide: true });
    if (!text || ctx().chatId !== id) return;
    await setChat(text);
    cfg().saved[charKey()] = text;
    ctx().saveSettingsDebounced();
    const last = ctx().chat.length - 1 - Number(cfg().keep);
    if (last >= 0) await ctx().executeSlashCommandsWithOptions(`/hide 0-${last}`);
    toastr.success(t('saved'));
  } catch (e) {
    console.error(KEY, e);
    toastr.error(t('fail'));
  } finally {
    busy = false;
  }
}
async function load() {
  const s = cfg().saved[charKey()];
  if (!s) return toastr.warning(t('none'));
  await setChat(s);
  toastr.success(t('saved'));
}
async function clear() {
  if (!charKey()) return toastr.warning(t('nochar'));
  if (!confirm(t('sure'))) return;
  delete cfg().saved[charKey()];
  ctx().saveSettingsDebounced();
  await setChat('');
}

function render() {
  const s = cfg();
  const row = (id, icon, name, help) => `<button class="menu_button sh-btn" id="sh_${id}"><i class="fa-solid ${icon}"></i><span><b>${t(name)}</b><small>${t(help)}</small></span></button>`;
  $('#sh_body').html(`
    <div class="sh-lang">
      <button class="menu_button" data-l="th">ไทย</button><button class="menu_button" data-l="en">English</button>
    </div>
    <div class="sh-help"><i class="fa-solid fa-circle-question"></i> ${t('help')}</div>
    ${row('sum', 'fa-wand-magic-sparkles', 'sum', 'h1')}
    ${row('load', 'fa-book-open', 'load', 'h2')}
    ${row('clear', 'fa-trash-can', 'clear', 'h3')}
    <label>${t('keep')} <input type="number" min="2" class="text_pole" id="sh_keep" value="${Number(s.keep)}"></label>
    <label class="checkbox_label"><input type="checkbox" id="sh_auto" ${s.auto ? 'checked' : ''}> ${t('auto')}</label>
    <small>${t('note')}</small>`);
  $(`#sh_body [data-l="${s.lang}"]`).addClass('sh-on');
}

jQuery(() => {
  $('#extensions_settings2').append(`<div class="inline-drawer" id="sh_root">
    <div class="inline-drawer-toggle inline-drawer-header"><b><i class="fa-solid fa-feather-pointed"></i> Sum Helper</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div>
    <div class="inline-drawer-content" id="sh_body"></div></div>`);
  render();
  const save = () => ctx().saveSettingsDebounced();
  $('#sh_root')
    .on('click', '[data-l]', function () { cfg().lang = this.dataset.l; save(); render(); })
    .on('click', '#sh_sum', summarize)
    .on('click', '#sh_load', load)
    .on('click', '#sh_clear', clear)
    .on('change', '#sh_keep', function () { cfg().keep = Math.max(2, Number(this.value) || 10); save(); })
    .on('change', '#sh_auto', function () { cfg().auto = this.checked; save(); });
  const c = ctx();
  c.eventSource.on(c.eventTypes.CHAT_CHANGED, async () => {
    const x = ctx();
    const s = cfg().saved[charKey()];
    if (cfg().auto && s && x.chat.length <= 1 && x.chatMetadata[KEY] === undefined) await setChat(s);
    else inject();
  });
  inject();
});
