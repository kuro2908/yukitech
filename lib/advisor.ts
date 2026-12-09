import "server-only";
import { getDb } from "./db";
import { getProductsByIds, type ProductCard } from "./catalog";
import { tagLabel } from "./tags";
import { vnd, lines } from "./format";

export type AdvisorOption = {
  id: number;
  question_id: number;
  label: string;
  description: string | null;
  value: string | null;
  min_price: number | null;
  max_price: number | null;
  criteria: Record<string, number>;
  sort: number;
};

export type AdvisorQuestion = {
  id: number;
  step: number;
  title: string;
  help: string | null;
  category_id: number | null;
  category_slug: string | null;
  category_name: string | null;
  multi: number;
  is_active: number;
  sort: number;
  options: AdvisorOption[];
};

export const MIN_MATCH = 70;
export const STEP_NAMES = ["Thiết bị", "Mục đích", "Ngân sách", "Ưu tiên"];

export function getAdvisorQuestions(includeInactive = false): AdvisorQuestion[] {
  const db = getDb();
  const qs = db
    .prepare(
      `SELECT q.*, c.slug AS category_slug, c.name AS category_name FROM advisor_questions q
       LEFT JOIN categories c ON c.id = q.category_id ${includeInactive ? "" : "WHERE q.is_active = 1"}
       ORDER BY q.step, q.sort, q.id`,
    )
    .all() as Omit<AdvisorQuestion, "options">[];
  const opts = db.prepare("SELECT * FROM advisor_options ORDER BY sort, id").all() as (Omit<AdvisorOption, "criteria"> & { criteria: string })[];
  return qs.map((q) => ({
    ...q,
    options: opts
      .filter((o) => o.question_id === q.id)
      .map((o) => {
        let criteria: Record<string, number> = {};
        try {
          criteria = JSON.parse(o.criteria || "{}");
        } catch {}
        return { ...o, criteria };
      }),
  }));
}

export type AdvisorAnswers = { device?: number; purpose?: number; budget?: number; priorities: number[] };

export function parseAnswers(sp: Record<string, string | string[] | undefined>): AdvisorAnswers {
  const num = (v: string | string[] | undefined) => {
    const n = Number(Array.isArray(v) ? v[0] : v);
    return Number.isInteger(n) && n > 0 ? n : undefined;
  };
  const pr = Array.isArray(sp.priorities) ? sp.priorities.join(",") : sp.priorities ?? "";
  return {
    device: num(sp.device),
    purpose: num(sp.purpose),
    budget: num(sp.budget),
    priorities: pr.split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 3),
  };
}

export type Recommendation = {
  product: ProductCard;
  score: number;
  reasons: string[];
  notes: string[];
  matchedTags: string[];
  withinBudget: boolean;
  budgetGap: number;
};

export type AdvisorResult = {
  category: { id: number; slug: string; name: string } | null;
  selections: { step: number; label: string }[];
  recommendations: Recommendation[];
  nearest: Recommendation[];
  perfect: boolean;
  criteriaCount: number;
};

export function runAdvisor(answers: AdvisorAnswers): AdvisorResult {
  const db = getDb();
  const questions = getAdvisorQuestions();
  const allOptions = new Map(questions.flatMap((q) => q.options.map((o) => [o.id, { ...o, step: q.step }] as const)));
  const device = answers.device ? allOptions.get(answers.device) : undefined;
  const empty: AdvisorResult = { category: null, selections: [], recommendations: [], nearest: [], perfect: false, criteriaCount: 0 };
  if (!device?.value) return empty;
  const category = db.prepare("SELECT id, slug, name FROM categories WHERE slug = ? AND is_visible = 1").get(device.value) as
    | { id: number; slug: string; name: string }
    | undefined;
  if (!category) return empty;

  const purpose = answers.purpose ? allOptions.get(answers.purpose) : undefined;
  const budget = answers.budget ? allOptions.get(answers.budget) : undefined;
  const priorities = answers.priorities.map((id) => allOptions.get(id)).filter(Boolean) as (AdvisorOption & { step: number })[];

  const selections = [device, purpose, budget, ...priorities].filter(Boolean).map((o) => ({ step: o!.step, label: o!.label }));

  // Gộp trọng số tiêu chí từ mục đích + ưu tiên.
  const weights = new Map<string, { w: number; source: string }>();
  for (const opt of [purpose, ...priorities]) {
    if (!opt) continue;
    for (const [tag, w] of Object.entries(opt.criteria)) {
      const prev = weights.get(tag);
      weights.set(tag, { w: (prev?.w ?? 0) + Number(w), source: prev?.source ?? opt.label });
    }
  }
  const maxScore = [...weights.values()].reduce((s, x) => s + x.w, 0);

  const products = db
    .prepare("SELECT id, price, stock, cons FROM products WHERE category_id = ? AND is_visible = 1")
    .all(category.id) as { id: number; price: number; stock: number; cons: string }[];
  const tagRows = db
    .prepare(`SELECT product_id, tag FROM product_tags WHERE product_id IN (SELECT id FROM products WHERE category_id = ?)`)
    .all(category.id) as { product_id: number; tag: string }[];
  const cards = new Map(getProductsByIds(products.map((p) => p.id)).map((c) => [c.id, c]));

  const scored: Recommendation[] = products
    .filter((p) => cards.has(p.id))
    .map((p) => {
      const tags = new Set(tagRows.filter((t) => t.product_id === p.id).map((t) => t.tag));
      const matched = [...weights.entries()].filter(([t]) => tags.has(t));
      const missed = [...weights.entries()].filter(([t]) => !tags.has(t));
      const tagPct = maxScore ? matched.reduce((s, [, x]) => s + x.w, 0) / maxScore : 1;

      let budgetPct = 1;
      let withinBudget = true;
      let budgetGap = 0;
      if (budget) {
        const min = budget.min_price ?? 0;
        const max = budget.max_price ?? Infinity;
        if (p.price > max) {
          withinBudget = false;
          budgetGap = p.price - max;
          budgetPct = Math.max(0, 1 - (budgetGap / max) * 1.5);
        } else if (p.price < min) {
          budgetPct = 0.85;
          budgetGap = p.price - min;
        } else if (Number.isFinite(max)) {
          budgetGap = p.price - max;
        }
      }
      const score = Math.max(0, Math.min(100, Math.round(100 * (0.65 * tagPct + 0.35 * budgetPct))));

      const reasons = matched.sort((a, b) => b[1].w - a[1].w).map(([t, x]) => `${tagLabel(t)} — đáp ứng “${x.source}”`);
      if (budget && withinBudget && budgetGap < 0 && Number.isFinite(budget.max_price ?? Infinity) && p.price >= (budget.min_price ?? 0))
        reasons.push(`Tiết kiệm ${vnd(-budgetGap)} so với trần ngân sách ${budget.label}`);
      else if (budget && withinBudget && p.price >= (budget.min_price ?? 0)) reasons.push(`Nằm trong ngân sách ${budget.label}`);

      const notes: string[] = [];
      if (budget && !withinBudget) notes.push(`Vượt ngân sách ${vnd(budgetGap)} — cân nhắc nếu có thể tăng ngân sách.`);
      if (budget && p.price < (budget.min_price ?? 0)) notes.push("Giá thấp hơn khoảng ngân sách bạn chọn, cấu hình có thể đơn giản hơn kỳ vọng.");
      for (const [t] of missed.slice(0, 2)) notes.push(`Chưa đáp ứng: ${tagLabel(t).toLowerCase()}.`);
      const con = lines(p.cons)[0];
      if (con) notes.push(`Lưu ý từ YUKITECH Lab: ${con}.`);
      if (p.stock > 0 && p.stock <= 5) notes.push(`Chỉ còn ${p.stock} sản phẩm trong kho.`);
      if (p.stock === 0) notes.push("Tạm hết hàng — có thể đặt trước.");

      return { product: cards.get(p.id)!, score, reasons, notes, matchedTags: matched.map(([t]) => t), withinBudget, budgetGap };
    })
    .sort((a, b) => b.score - a.score || (b.product.rating ?? 0) - (a.product.rating ?? 0) || b.product.sold_count - a.product.sold_count);

  const recommendations = scored.filter((r) => r.score >= MIN_MATCH).slice(0, 3);
  return {
    category,
    selections,
    recommendations,
    nearest: recommendations.length ? [] : scored.slice(0, 3),
    perfect: recommendations[0]?.score === 100,
    criteriaCount: weights.size,
  };
}
