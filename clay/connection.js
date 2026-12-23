import {
  clearKey,
  configure,
  connected,
  describeError,
  settings,
  testKey,
} from './deepseek.js'

export function setupConnection($, clear) {
  const modal = $('#connection'),
    input = $('#whale-key'),
    model = $('#whale-model'),
    memory = $('#whale-memory'),
    review = $('#whale-review'),
    rounds = $('#whale-rounds'),
    status = $('#whale-status'),
    test = $('#whale-test'),
    enable = $('#whale-save'),
    reset = $('#whale-clear')
  let attempt
  const update = () => {
    $('#api').classList.toggle('linked', connected())
    if ($('#whale-config'))
      $('#whale-config').textContent = connected()
        ? 'API Key · 已启用'
        : '设置 API Key'
    input.placeholder = connected()
      ? '已启用，留空沿用当前密钥'
      : '粘贴 DeepSeek API Key'
    reset.disabled = !connected() && !input.value && !attempt
  }
  function stop() {
    attempt?.abort()
    attempt = null
    input.disabled =
      model.disabled =
      memory.disabled =
      review.disabled =
      rounds.disabled =
      enable.disabled =
      test.disabled =
        false
  }
  function open() {
    clear()
    input.value = ''
    model.value = settings().model
    memory.checked = settings().memory
    review.checked = settings().review
    rounds.value = String(settings().rounds)
    update()
    status.textContent = connected() ? '当前页面已启用直连。' : '尚未启用直连。'
    modal.showModal()
  }
  $('#api').onclick = open
  modal.onclose = () => {
    stop()
    input.value = ''
  }
  $('#whale-close').onclick = () => modal.close()
  input.oninput = update
  reset.onclick = () => {
    stop()
    clearKey()
    input.value = ''
    model.value = settings().model
    memory.checked = false
    update()
    status.textContent = '已清除页面密钥。'
  }
  function save(tested) {
    configure(
      input.value,
      model.value,
      memory.checked,
      review.checked,
      Number(rounds.value),
    )
    input.value = ''
    update()
    status.textContent = tested
      ? '连接成功，已启用大肥鱼。'
      : '本页已启用，尚未测试连接。'
  }
  enable.onclick = () => {
    try {
      save(false)
    } catch (e) {
      status.textContent = describeError(e)
    }
  }
  test.onclick = async () => {
    const controller = (attempt = new AbortController())
    input.disabled =
      model.disabled =
      memory.disabled =
      review.disabled =
      rounds.disabled =
      enable.disabled =
      test.disabled =
        true
    reset.disabled = false
    status.textContent = '正在测试连接…'
    try {
      await testKey(input.value, model.value, controller)
      if (attempt === controller) save(true)
    } catch (e) {
      if (attempt === controller)
        status.textContent =
          describeError(e) + (connected() ? ' 仍沿用原设置。' : '')
    } finally {
      if (attempt === controller) {
        stop()
        update()
      }
    }
  }
  return open
}
