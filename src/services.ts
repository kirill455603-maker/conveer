import { balance as b, levels, economyRules } from './config'
import type { Game } from './sim'
export type Mode = 'campaign' | 'daily' | 'endless' | 'free'
export type Run = {
  mode: Mode
  idx: number
  g: Game
  date: string
  wave: number
  bonus: number[]
  continued: boolean
}
export const today = () => new Date().toISOString().slice(0, 10)
export const week = () => String(Math.floor((Date.now() / 86400000 + 3) / 7))
export function profile() {
  return {
    version: 1,
    overhead: null as boolean | null,
    coins: 0,
    gems: 0,
    xp: 0,
    city: 0,
    income: 0,
    time: Date.now(),
    stars: [] as number[],
    records: {} as Record<number, { seconds: number; length: number }>,
    attempts: [] as number[],
    best: 0,
    recordTime: 0,
    recordPeak: 0,
    seen: [] as number[],
    claimed: [] as string[],
    dates: [] as string[],
    visits: [] as string[],
    tasks: {} as Record<string, number>,
    skins: [0],
    skin: 0,
    noAds: false,
    links: 0,
    deliveries: 0,
    sound: { music: 0.22, sfx: 0.46, vibrate: true },
    run: null as Run | null,
    sandbox: null as Game | null,
  }
}
export type Profile = ReturnType<typeof profile>
export function decode(raw: string | null): Profile | null {
  try {
    const p = JSON.parse(raw || 'null')
    if (p?.version !== 1 || !Number.isFinite(p.coins) || p.coins < 0 || !Array.isArray(p.stars))
      return null
    for (const g of [p.run?.g, p.sandbox])
      if (
        g &&
        (!Array.isArray(g.nodes) ||
          !g.l?.orders ||
          !Array.isArray(g.belts) ||
          g.nodes.some((n: { id: number }) => n.id < 0 || n.id > 34))
      )
        return null
    for (const g of [p.run?.g, p.sandbox] as (Game | undefined)[]) {
      if (!g) continue
      g.surge ??= 0
      g.charge ??= 1
      for (const m of g.nodes) m.facing ??= 0
    }
    return { ...profile(), ...p }
  } catch {
    return null
  }
}
export class PlatformService {
  load() {
    return decode(localStorage.factory) || decode(localStorage.backup)
  }
  save(p: Profile) {
    const raw = JSON.stringify(p)
    if (localStorage.factory && decode(localStorage.factory)) localStorage.backup = localStorage.factory
    localStorage.factory = raw
  }
}
export class AnalyticsService {
  emit(name: string, data: object = {}) {
    let log: object[] = []
    try {
      const history = JSON.parse(localStorage.events || '[]')
      if (Array.isArray(history)) log = history
    } catch {
      /* Analytics should never prevent launching the game. */
    }
    log.push({ name, time: Date.now(), ...data })
    localStorage.events = JSON.stringify(log.slice(-400))
  }
}
export class EconomyService {
  constructor(
    public state: Profile,
    private analytics: AnalyticsService,
  ) {}
  change(coins: number, gems: number, reason: string) {
    if (this.state.coins + coins < 0 || this.state.gems + gems < 0) return false
    this.state.coins += coins
    this.state.gems += gems
    this.analytics.emit('currency', { coins, gems, reason, balance: this.state.coins })
    return true
  }
  accrue(now = Date.now()) {
    const p = this.state
    p.income = Math.min(
      b.offline * p.city * b.income,
      p.income + Math.min(b.offline, Math.max(0, now - p.time) / 1000) * p.city * b.income,
    )
    p.time = Math.max(p.time, now)
  }
  upgrade() {
    this.accrue()
    if (this.state.city >= b.stageMax || !this.change(-cost(this.state.city), 0, 'city')) return false
    this.state.city++
    this.analytics.emit('factory_upgraded', { city: this.state.city })
    return true
  }
}
export const cost = (n: number) => b.stageCost + economyRules.stepPrice * n
export const unlocked = (p: Profile) => Math.min(levels.length - 1, p.stars.filter(Boolean).length)
export class RemoteConfigService {
  constructor(public mode: 'Development' | 'Testing' | 'Production' | 'Disabled' = 'Disabled') {}
  get test() {
    return this.mode === 'Testing' || this.mode === 'Development'
  }
}
export type Reward = 'double' | 'bonus' | 'continue' | 'income' | 'hint'
export type Sku = 'no_ads' | 'starter' | 'theme' | 'coins' | 'premium'
export class AdService {
  constructor(private config: RemoteConfigService) {}
  async reward(_slot: Reward) {
    return this.config.test
  }
}
export class PurchaseService {
  constructor(private config: RemoteConfigService) {}
  async buy(_sku: Sku) {
    return this.config.test
  }
}
export class MonetizationService {
  constructor(
    public ads: AdService,
    public purchases: PurchaseService,
    private analytics: AnalyticsService,
  ) {}
  async reward(slot: Reward, grant: () => void) {
    if (await this.ads.reward(slot)) {
      grant()
      this.analytics.emit('rewarded_ad_completed', { slot })
    }
  }
  async buy(sku: Sku, grant: () => void) {
    if (await this.purchases.buy(sku)) {
      grant()
      this.analytics.emit('purchase_completed', { sku })
    }
  }
}
