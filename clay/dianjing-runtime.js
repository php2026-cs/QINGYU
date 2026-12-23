// 纯规则时钟：只负责“什么时候该执行哪条规则”，不碰 DOM、Three 或存档。
// 方便在 Node 中直接验证边沿触发、显形首次评估、定时与去抖。

export const USE_DEBOUNCE = 0.4

/**
 * @param {{rules: Array}} spell 已经过 validateSpell 的术式
 * @returns 运行时控制器
 */
export function createRuntime(spell, { useDebounce = USE_DEBOUNCE } = {}) {
  const rules = spell.rules,
    radii = [
      ...new Set(
        rules.flatMap((rule) =>
          rule.when.type === 'enterRadius' || rule.when.type === 'leaveRadius'
            ? [rule.when.radius]
            : [],
        ),
      ),
    ]
  let active = false,
    lastUse = -Infinity,
    inside = new Map(),
    next = []

  function fireRule(index, result) {
    for (const action of rules[index].then) result.push({ rule: index, action })
  }

  function evaluate(time, distance, initial) {
    const result = []
    if (!active) return result
    // 半径存在性按半径统一追踪。显形第一次评估时 inside 全是 false，所以
    // 玩家已在半径内会立刻产生一次 enter；已经在半径外不会误触 leave。
    const edges = new Map()
    for (const radius of radii) {
      const was = inside.get(radius) === true,
        now = distance <= radius
      if (was !== now) {
        inside.set(radius, now)
        edges.set(radius, now)
      }
    }
    // 规则表顺序就是确定性执行顺序；onSummon 与首次 enter 同回合时也按此顺序。
    rules.forEach((rule, index) => {
      let fired = false
      switch (rule.when.type) {
        case 'onSummon':
          fired = initial
          break
        case 'enterRadius':
          fired = edges.get(rule.when.radius) === true
          break
        case 'leaveRadius':
          fired = edges.get(rule.when.radius) === false
          break
        case 'everySeconds':
          if (!initial && next[index] != null && time >= next[index]) {
            fired = true
            next[index] = time + rule.when.seconds
          }
          break
      }
      if (fired) fireRule(index, result)
    })
    return result
  }

  return {
    manifest(time, distance) {
      active = true
      lastUse = -Infinity
      inside = new Map(radii.map((radius) => [radius, false]))
      next = rules.map((rule) =>
        rule.when.type === 'everySeconds' ? time + rule.when.seconds : null,
      )
      return evaluate(time, distance, true)
    },
    tick(time, distance) {
      return evaluate(time, distance, false)
    },
    use(time) {
      if (!active || time - lastUse < useDebounce) return []
      lastUse = time
      const result = []
      rules.forEach((rule, index) => {
        if (rule.when.type === 'onUse') fireRule(index, result)
      })
      return result
    },
    recall() {
      active = false
      inside = new Map()
      next = []
      lastUse = -Infinity
    },
    get active() {
      return active
    },
  }
}
