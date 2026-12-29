const KEY = 'sumHelper';
const PROMPT = '[Pause the roleplay. Write ONLY a memory summary in {L}, about {N} tokens at most, short bullets: current situation, relationships, secrets and who knows them, promises and deadlines, key past events, and small details (nicknames and how each character speaks, habits, likes and dislikes, meaningful items, current feelings, unresolved threads, running jokes). Merge with the previous summary. Keep earlier small details unless the story has changed them. No narration, no HUD, no tags.]\nPrevious summary:\n';
const MARK = '===TH===';
const TH_ASK = `\n\nAfter the English summary, write a line containing only ${MARK}, then a Thai translation of that summary for the user to read.`;
const T = {
  th: { history: 'ประวัติสรุป', size: 'ความยาวสรุป', s1: 'สั้น', s2: '★ แนะนำ', s3: 'ละเอียด', use: 'ใช้อันนี้', reset: 'คืนต้นฉบับ', big: 'ขยาย', thView: 'คำแปลไทย (ตามฉบับแรก)', pin: 'ห้ามลืม', pinEg: 'ตัวอย่าง:\nเรียกเราว่า หนู\nเราแพ้กุ้ง\nสัญญาว่าจะไปทะเลด้วยกันวันเสาร์', pinAdd: ['ชื่อเรียก', 'ชอบ / ไม่ชอบ', 'สัญญา', 'ความลับ', 'ของสำคัญ'], pinInfo: ['มีไว้ทำไม: โน้ตแปะให้บอทอ่านทุกครั้งก่อนตอบ สรุปกี่รอบก็ไม่หาย', 'ใช้ตอนไหน: เมื่อบอทลืมหรือจำผิด หรือมีเรื่องที่ห้ามพลาด', 'ใช้ยังไง: กดปุ่ม + เลือกหัวข้อ หรือพิมพ์เองบรรทัดละเรื่อง ระบบบันทึกให้เอง', 'ตัวอย่าง: สัญญา: เสาร์นี้ไปทะเลด้วยกัน', 'ไม่กรอกก็ได้ ยิ่งยาวยิ่งใช้ token และปุ่มลบสรุปจะไม่ลบช่องนี้'], pinHelp: 'ส่งให้บอทตัวนี้ทุกครั้ง ไม่ถูกสรุปทับ (ยิ่งยาวยิ่งใช้ token)', undo: 'ย้อนการสรุปครั้งนี้', empty: 'ยังไม่มีประวัติ', guide: 'อ่านคู่มือ', remind: 'เตือนเมื่อมีข้อความถึง', float: 'แสดงปุ่มลอย', count: 'ข้อความที่บอทอ่านอยู่', now: 'ได้เวลา sum แล้วค่ะ ♡', sum: 'สรุป', load: 'โหลดสรุป', clear: 'ลบสรุป', help: 'วิธีใช้', keep: 'เก็บข้อความล่าสุดไว้', auto: 'โหลดให้เองเมื่อขึ้นแชทใหม่',
    h1: 'กดเมื่อแชทเริ่มยาว ตรวจแก้สรุปแล้วกดบันทึก ข้อความเก่าจะถูกซ่อน', h2: 'ใส่สรุปล่าสุดของบอทตัวนี้ลงในแชทปัจจุบัน', h3: 'ลบสรุปของบอทตัวนี้ ใช้ตอนเริ่มเรื่องใหม่',
    note: 'สรุปยังนับเป็น token แต่สั้นกว่าประวัติแชทมาก', wait: 'กำลังสรุป…', saved: 'บันทึกแล้ว', none: 'ยังไม่มีสรุป', nochar: 'เปิดแชทกับบอทก่อน', fail: 'สรุปไม่สำเร็จ ลองอีกครั้ง', ok: 'บันทึก', sure: 'ลบสรุปของบอทตัวนี้?' },
  en: { history: 'Summary history', size: 'Summary length', s1: 'Short', s2: '★ Recommended', s3: 'Detailed', use: 'Use this', reset: 'Restore original', big: 'Expand', thView: 'Thai translation (of the first version)', pin: 'Never forget', pinEg: 'Example:\nCall me Mimi\nI am allergic to shrimp\nWe promised to go to the beach on Saturday', pinAdd: ['Nickname', 'Likes / dislikes', 'Promise', 'Secret', 'Important item'], pinInfo: ['What it is for: a note the bot reads before every reply. Summarizing never removes it.', 'When to use: the bot forgot or mixed something up, or something must not be missed.', 'How: tap a + button or type one fact per line. It saves by itself.', 'Example: Promise: beach together this Saturday', 'Optional. Longer notes use more tokens. Delete summary does not clear it.'], pinHelp: 'Sent to this character every time and never overwritten. Longer notes use more tokens.', undo: 'Undo this summary', empty: 'No history yet', guide: 'Read the guide', remind: 'Remind me at this many messages', float: 'Show floating button', count: 'Messages the bot is reading', now: 'Time to summarize ♡', sum: 'Summarize', load: 'Load summary', clear: 'Delete summary', help: 'How to use', keep: 'Recent messages to keep', auto: 'Load automatically in new chats',
    h1: 'Press when the chat gets long. Check the summary and save. Older messages are hidden.', h2: 'Puts this character’s latest summary into the current chat.', h3: 'Deletes this character’s summary. Use it to start a fresh story.',
    note: 'The summary still uses tokens, but far fewer than the full history.', wait: 'Summarizing…', saved: 'Saved', none: 'No summary yet', nochar: 'Open a character chat first', fail: 'Summary failed. Try again.', ok: 'Save', sure: 'Delete this character’s summary?' },
};
const ctx = () => SillyTavern.getContext();
function cfg() {
  const s = ctx().extensionSettings;
  const o = (s[KEY] ??= { lang: 'th', keep: 10, auto: true, saved: {} });
  o.remind ??= 20;
  o.size ??= 600;
  o.history ??= {};
  o.float ??= true;
  o.pins ??= {};
  return o;
}
const t = (k) => T[cfg().lang][k];
const charKey = () => ctx().characters[ctx().characterId]?.avatar;

function inject() {
  const c = ctx();
  const s = c.chatMetadata[KEY];
  const pin = cfg().pins[charKey()]?.trim();
  c.setExtensionPrompt(KEY, [pin && `[Never forget]\n${pin}`, s && `[Story memory]\n${s}`].filter(Boolean).join('\n\n'), 1, 4, false, 0);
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
    const thai = cfg().lang === 'th';
    const draft = await c.generateQuietPrompt({ quietPrompt: PROMPT.replace('{L}', 'English').replace('{N}', cfg().size) + (c.chatMetadata[KEY] || '-') + (thai ? TH_ASK : '') });
    if (!draft?.trim()) return toastr.error(t('fail'));
    const [en, th = ''] = draft.split(MARK).map((x) => x.trim());
    if (!en) return toastr.error(t('fail'));
    const head = thai && th ? `<div style="text-align:left"><b>คำแปลไทย (อ่านอย่างเดียว ไม่ถูกบันทึก)</b><div style="white-space:pre-wrap;max-height:35vh;overflow-y:auto">${esc(th)}</div><hr><b>ฉบับอังกฤษ (ฉบับนี้จะถูกบันทึก)</b></div>` : t('sum');
    const text = await c.callGenericPopup(head, c.POPUP_TYPE.INPUT, en, { rows: 15, okButton: t('ok'), wide: true, large: true });
    if (!text || ctx().chatId !== id) return;
    const prev = ctx().chatMetadata[KEY] || '';
    const last = ctx().chat.length - 1 - Number(cfg().keep);
    const ids = ctx().chat.map((m, i) => (i <= last && !m.is_system ? i : -1)).filter((i) => i >= 0);
    const list = (cfg().history[charKey()] ??= []);
    list.unshift({ t: Date.now(), text, orig: text, th: thai ? th : '', prev, chat: id, ids });
    list.splice(10);
    await setChat(text);
    cfg().saved[charKey()] = text;
    ctx().saveSettingsDebounced();
    if (last >= 0) await ctx().executeSlashCommandsWithOptions(`/hide 0-${last}`);
    update();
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

const count = () => ctx().chat?.filter((m) => !m.is_system).length || 0;
let warned = false;
function update() {
  $('#sh_pin').not(':focus').val(cfg().pins[charKey()] || '').prop('disabled', !charKey());
  const n = count(), max = Number(cfg().remind), due = !!charKey() && n >= max;
  $('#sh_fab').toggle(cfg().float).toggleClass('sh-due', due);
  $('.sh-count').html(`${t('count')} <b>${n} / ${max}</b><i style="--p:${Math.min(100, (n / max) * 100)}%"></i>${due ? `<em>${t('now')}</em>` : ''}`);
  if (due && !warned) toastr.info(t('now'), 'Sum Helper');
  warned = due;
}
function paint() {
  const el = document.querySelector('#sh_root .inline-drawer-header b');
  if (el) document.documentElement.style.setProperty('--sh-a', getComputedStyle(el).color);
}
let timer;
function wake() {
  paint();
  clearTimeout(timer);
  $('#sh_fab').removeClass('sh-idle');
  timer = setTimeout(() => { if (!$('#sh_menu').is(':visible')) $('#sh_fab').addClass('sh-idle'); }, 3000);
}
function floating() {
  $('body').append('<div id="sh_fab" role="button" tabindex="0" aria-label="Sum Helper"><i class="fa-solid fa-feather-pointed"></i></div><div id="sh_menu" class="sh-ui"></div>');
  const fab = document.getElementById('sh_fab');
  const place = (x, y) => {
    fab.style.left = `${Math.max(4, Math.min(innerWidth - 52, x))}px`;
    fab.style.top = `${Math.max(60, Math.min(innerHeight - 130, y))}px`;
  };
  const p = cfg().pos;
  place(p?.x ?? innerWidth - 56, p?.y ?? innerHeight * 0.45);
  let start, moved, x = 0, y = 0, frame = 0;
  const drop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    fab.style.transform = '';
    if (moved) place(x, y);
  };
  fab.addEventListener('pointerdown', (e) => {
    const left = fab.offsetLeft, top = fab.offsetTop;
    start = { left, top, x: e.clientX - left, y: e.clientY - top, cx: e.clientX, cy: e.clientY };
    moved = false;
    fab.setPointerCapture(e.pointerId);
    wake();
  });
  fab.addEventListener('pointermove', (e) => {
    if (!start || Math.hypot(e.clientX - start.cx, e.clientY - start.cy) < 8) return;
    moved = true;
    $('#sh_menu').hide();
    x = e.clientX - start.x;
    y = e.clientY - start.y;
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      if (start) fab.style.transform = `translate3d(${x - start.left}px, ${y - start.top}px, 0)`;
    });
  });
  fab.addEventListener('pointerup', () => {
    start = null;
    drop();
    if (moved) { cfg().pos = { x: fab.offsetLeft, y: fab.offsetTop }; ctx().saveSettingsDebounced(); }
    else $('#sh_menu').toggle();
    update();
    wake();
  });
  fab.addEventListener('pointercancel', () => { start = null; drop(); });
  fab.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#sh_menu').toggle(); });
  $('#sh_menu').on('click', '.sh-btn', function (e) {
    e.stopPropagation();
    $('#sh_menu').hide();
    wake();
    ({ sum: summarize, load, clear, guide, history })[this.dataset.a]();
  }).on('click', (e) => e.stopPropagation());
  wake();
}

const G = {
  th: { why: 'มีไว้ทำอะไร', whyText: 'ทุกครั้งที่กดส่ง บอทต้องอ่านแชทใหม่ทั้งหมด แชทยิ่งยาว token ยิ่งเยอะ พอเต็ม บอทจะเริ่มลืม ตัวช่วยนี้ย่อเรื่องเก่าให้เหลือสรุปสั้น ๆ', before: 'ก่อน sum: อ่านทุกข้อความ', after: 'หลัง sum: สรุป + ข้อความล่าสุด', how: 'ใช้ยังไง', steps: ['แชทเริ่มยาว ปุ่มขนนกจะขึ้น !', 'แตะปุ่ม แล้วกด สรุป', 'รอ AI เขียน ตรวจแก้ แล้วกดบันทึก', 'เล่นต่อได้เลย ข้อความเก่ายังอ่านได้ แค่บอทไม่อ่าน'], other: 'ปุ่มอื่น', load: 'โหลดสรุป: เอาเรื่องเดิมไปต่อในแชทใหม่ของบอทตัวเดิม', clear: 'ลบสรุป: กดก่อนขึ้นแชทใหม่ ถ้าอยากเริ่มเรื่องใหม่', tip: 'สรุปบันทึกเป็นภาษาอังกฤษ ถ้าเลือกไทยจะมีคำแปลให้อ่าน เรื่องสำคัญให้พิมพ์ในช่อง ห้ามลืม ส่วนหน้าประวัติมีปุ่มขยายและคืนต้นฉบับ สรุปอาจตกรายละเอียด อ่านก่อนบันทึกทุกครั้งนะคะ' },
  en: { why: 'What it is for', whyText: 'Every time you send, the bot rereads the whole chat. Longer chats cost more tokens, and once full the bot starts forgetting. This shrinks old events into a short summary.', before: 'Before: reads every message', after: 'After: summary + recent messages', how: 'How to use it', steps: ['When the chat gets long, the feather shows !', 'Tap it, then Summarize', 'Wait, check the summary, save', 'Keep playing. You can still read old messages; the bot skips them'], other: 'Other buttons', load: 'Load summary: continue the story in a new chat with the same character', clear: 'Delete summary: press before a new chat to start fresh', tip: 'Summaries are saved in English. Put must-keep facts in Never forget. History has expand and restore buttons. Summaries can miss details, so read before saving.' },
};
function guide() {
  const g = G[cfg().lang], c = ctx();
  const icons = ['fa-bell', 'fa-feather-pointed', 'fa-pen', 'fa-heart'];
  const bars = (n) => '<span></span>'.repeat(n);
  c.callGenericPopup(`<div class="sh-guide">
    <h3><i class="fa-solid fa-feather-pointed"></i> ${g.why}</h3><p>${g.whyText}</p>
    <div class="sh-pic"><figure><div>${bars(9)}</div><figcaption>${g.before}</figcaption></figure><i class="fa-solid fa-arrow-right"></i><figure><div><b></b>${bars(3)}</div><figcaption>${g.after}</figcaption></figure></div>
    <h3>${g.how}</h3>${g.steps.map((x, i) => `<div class="sh-step"><i class="fa-solid ${icons[i]}"></i><div>${i + 1}. ${x}</div></div>`).join('')}
    <h3>${g.other}</h3><div class="sh-step"><i class="fa-solid fa-book-open"></i><div>${g.load}</div></div><div class="sh-step"><i class="fa-solid fa-trash-can"></i><div>${g.clear}</div></div>
    <p>${g.tip}</p></div>`, c.POPUP_TYPE.TEXT, '', { wide: true, allowVerticalScrolling: true });
}

const esc = (x) => String(x).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
function history() {
  const key = charKey();
  if (!key) return toastr.warning(t('nochar'));
  const list = (cfg().history[key] ??= []);
  if (!list.length && cfg().saved[key]) list.push({ t: Date.now(), text: cfg().saved[key], ids: [] });
  const items = list.map((h, i) => `<details class="sh-item" ${i ? '' : 'open'}><summary>${new Date(h.t).toLocaleString(cfg().lang)}</summary>
    <div style="text-align:right"><i class="fa-solid fa-maximize" role="button" tabindex="0" title="${t('big')}" data-h="big" data-t="${h.t}" style="cursor:pointer;padding:8px"></i></div>
    <textarea class="text_pole" rows="8">${esc(h.text)}</textarea>
    ${h.th ? `<details><summary>${t('thView')}</summary><div style="white-space:pre-wrap">${esc(h.th)}</div></details>` : ''}
    <button class="sh-chip" data-h="use" data-t="${h.t}">${t('use')}</button>
    <button class="sh-chip" data-h="reset" data-t="${h.t}">${t('reset')}</button>
    ${i === 0 && h.ids.length && h.chat === ctx().chatId ? `<button class="sh-chip" data-h="undo" data-t="${h.t}">${t('undo')}</button>` : ''}</details>`).join('');
  ctx().callGenericPopup(`<div class="sh-ui sh-hist" data-key="${esc(key)}"><h3>${t('history')}</h3>${items || t('empty')}</div>`, ctx().POPUP_TYPE.TEXT, '', { wide: true, large: true, allowVerticalScrolling: true });
}
async function historyClick() {
  const key = $(this).closest('.sh-hist').attr('data-key');
  if (key !== charKey() || busy) return;
  const h = cfg().history[key].find((x) => x.t === Number(this.dataset.t));
  if (!h) return;
  const box = $(this).closest('.sh-item').find('textarea');
  if (this.dataset.h === 'big') {
    const v = await ctx().callGenericPopup('', ctx().POPUP_TYPE.INPUT, box.val(), { rows: 30, wide: true, large: true, okButton: 'OK' });
    if (typeof v === 'string') box.val(v);
    return;
  }
  if (this.dataset.h === 'reset') {
    const orig = h.orig ?? h.text;
    if (ctx().chatMetadata[KEY] === h.text) await setChat(orig);
    if (cfg().saved[key] === h.text) cfg().saved[key] = orig;
    h.text = orig;
    box.val(orig);
  } else if (this.dataset.h === 'use') {
    h.orig ??= h.text;
    h.text = $(this).closest('.sh-item').find('textarea').val();
    await setChat(h.text);
    cfg().saved[key] = h.text;
  } else {
    if (h.chat !== ctx().chatId) return;
    for (const i of h.ids) await ctx().executeSlashCommandsWithOptions(`/unhide ${i}`);
    await setChat(h.prev);
    if (h.prev) cfg().saved[key] = h.prev;
    else delete cfg().saved[key];
    h.ids = [];
    $(this).remove();
  }
  ctx().saveSettingsDebounced();
  update();
  toastr.success(t('saved'));
}

function render() {
  const s = cfg();
  const row = (id, icon, name, help) => `<button class="sh-btn" data-a="${id}"><i class="fa-solid ${icon}"></i><span><b>${t(name)}</b><small>${t(help)}</small></span></button>`;
  $('#sh_body').html(`
    <div class="sh-lang">
      <button class="sh-chip" data-l="th">ไทย</button><button class="sh-chip" data-l="en">English</button>
    </div>
    <button class="sh-btn" data-a="guide"><i class="fa-solid fa-circle-question"></i><b>${t('guide')}</b></button>
    <div class="sh-count"></div>
    <div class="sh-help"><i class="fa-solid fa-circle-question"></i> ${t('help')}</div>
    ${row('sum', 'fa-wand-magic-sparkles', 'sum', 'h1')}
    ${row('load', 'fa-book-open', 'load', 'h2')}
    ${row('clear', 'fa-trash-can', 'clear', 'h3')}
    <button class="sh-btn" data-a="history"><i class="fa-solid fa-clock-rotate-left"></i><b>${t('history')}</b></button>
    <div><b>📌 ${t('pin')}</b> <i class="fa-solid fa-circle-question" role="button" tabindex="0" data-pinhelp title="${t('help')}" style="cursor:pointer;padding:8px"></i></div>
    <label><textarea class="text_pole" id="sh_pin" rows="4" placeholder="${esc(t('pinEg'))}"></textarea></label>
    <div>${t('pinAdd').map((x) => `<button class="sh-chip" data-pin="${esc(x)}">+ ${x}</button>`).join(' ')}</div>
    <small style="display:block;margin-bottom:10px">${t('pinHelp')}</small>
    <label>${t('size')} <select class="text_pole" id="sh_size">${[[300, 's1'], [600, 's2'], [1000, 's3']].map(([n, k]) => `<option value="${n}" ${n === Number(s.size) ? 'selected' : ''}>${t(k)} (~${n} tokens)</option>`).join('')}</select></label>
    <label>${t('keep')} <input type="number" min="2" class="text_pole" id="sh_keep" value="${Number(s.keep)}"></label>
    <label class="checkbox_label"><input type="checkbox" id="sh_auto" ${s.auto ? 'checked' : ''}> ${t('auto')}</label>
    <label>${t('remind')} <input type="number" min="4" class="text_pole" id="sh_remind" value="${Number(s.remind)}"></label>
    <label class="checkbox_label"><input type="checkbox" id="sh_float" ${s.float ? 'checked' : ''}> ${t('float')}</label>
    <small>${t('note')}</small>`);
  $('#sh_menu').html(`<div class="sh-title">🎀 Sum Helper</div><div class="sh-count"></div>${['sum:fa-wand-magic-sparkles', 'load:fa-book-open', 'clear:fa-trash-can', 'history:fa-clock-rotate-left', 'guide:fa-circle-question'].map((x) => { const [a, i] = x.split(':'); return `<button class="sh-btn" data-a="${a}"><i class="fa-solid ${i}"></i><b>${t(a)}</b></button>`; }).join('')}`);
  paint();
  update();
  $(`#sh_body [data-l="${s.lang}"]`).addClass('sh-on');
}

jQuery(() => {
  $('#extensions_settings2').append(`<div class="inline-drawer" id="sh_root">
    <div class="inline-drawer-toggle inline-drawer-header"><b><i class="fa-solid fa-feather-pointed"></i> Sum Helper</b><div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div></div>
    <div class="inline-drawer-content sh-ui" id="sh_body"></div></div>`);
  floating();
  render();
  $(document).on('click', '.sh-hist [data-h]', historyClick);
  const save = () => ctx().saveSettingsDebounced();
  $('#sh_root')
    .on('click', '[data-l]', function () { cfg().lang = this.dataset.l; save(); render(); })
    .on('click', '.sh-btn', function () { ({ sum: summarize, load, clear, guide, history })[this.dataset.a](); })
    .on('input', '#sh_pin', function () { if (!charKey()) return; cfg().pins[charKey()] = this.value; save(); inject(); })
    .on('click', '[data-pinhelp]', () => ctx().callGenericPopup(`<div style="text-align:left"><h3>📌 ${t('pin')}</h3>${t('pinInfo').map((x) => `<p>${x}</p>`).join('')}</div>`, ctx().POPUP_TYPE.TEXT, '', { allowVerticalScrolling: true }))
    .on('click', '[data-pin]', function () {
      if (!charKey()) return toastr.warning(t('nochar'));
      const box = $('#sh_pin'), old = box.val().trimEnd();
      box.val(`${old}${old ? '\n' : ''}${this.dataset.pin}: `).trigger('input').trigger('focus');
    })
    .on('change', '#sh_remind', function () { cfg().remind = Math.max(4, Number(this.value) || 20); save(); update(); })
    .on('change', '#sh_float', function () { cfg().float = this.checked; save(); update(); })
    .on('change', '#sh_size', function () { cfg().size = Number(this.value); save(); })
    .on('change', '#sh_keep', function () { cfg().keep = Math.max(2, Number(this.value) || 10); save(); })
    .on('change', '#sh_auto', function () { cfg().auto = this.checked; save(); });
  const c = ctx();
  c.eventSource.on(c.eventTypes.CHAT_CHANGED, async () => {
    const x = ctx();
    const s = cfg().saved[charKey()];
    if (cfg().auto && s && x.chat.length <= 1 && x.chatMetadata[KEY] === undefined) await setChat(s);
    else inject();
    warned = false;
    update();
  });
  for (const e of ['MESSAGE_SENT', 'MESSAGE_RECEIVED', 'MESSAGE_DELETED']) c.eventSource.on(c.eventTypes[e], update);
  inject();
  paint();
  c.eventSource.on(c.eventTypes.SETTINGS_UPDATED, paint);
});
