import { localeName, type Category, type Locale } from '@/lib/api'

// Helpers for the 2-level category tree (parent → subcategories).
// Mirrors vatix_website/lib/category-tree.ts. Works on the flat `GET /categories?all=1`
// list; when `parentId` is missing (older backend, or the default top-level list)
// every category is treated as top-level, so callers degrade to the old flat UI.
// A child whose parent is not in the list (e.g. parent inactive) is shown as top-level too.

export interface CategoryGroup {
  parent: Category
  children: Category[]
}

export interface CategoryOption {
  value: string
  label: string
}

/** Parent id of `c` if that parent is present in `cats`, else null. */
function parentIn(c: Category, ids: Set<number>): number | null {
  const p = c.parentId
  return p != null && p !== c.id && ids.has(p) ? p : null
}

/** Top-level groups in server order, each with its children (server order). */
export function groupByParent(cats: Category[]): CategoryGroup[] {
  const ids = new Set(cats.map(c => c.id))
  const kids = new Map<number, Category[]>()
  for (const c of cats) {
    const p = parentIn(c, ids)
    if (p != null) kids.set(p, [...(kids.get(p) ?? []), c])
  }
  return cats
    .filter(c => parentIn(c, ids) == null)
    .map(parent => ({ parent, children: kids.get(parent.id) ?? [] }))
}

/** Top-level categories only (homepage / category strips). */
export function topLevel(cats: Category[]): Category[] {
  return groupByParent(cats).map(g => g.parent)
}

/** Children of `parentId` present in `cats`. */
export function childrenOf(cats: Category[], parentId: number): Category[] {
  return cats.filter(c => c.parentId === parentId && c.id !== parentId)
}

/** The top-level id for `id`: its parent if it is a child, otherwise itself. */
export function rootIdOf(cats: Category[], id: number | null | undefined): number | null {
  if (id == null) return null
  const c = cats.find(x => x.id === id)
  if (!c) return id
  const ids = new Set(cats.map(x => x.id))
  return parentIn(c, ids) ?? id
}

function childLabel(parentName: string, childName: string): string {
  return `${parentName} › ${childName}`
}

export function otherLabel(locale: Locale): string {
  return locale === 'ar' ? 'أخرى' : 'Other'
}

/**
 * Filter options: every category, each parent followed by its children
 * ("Parent › Child"). Picking a parent filters the parent + its children server-side.
 */
export function filterOptions(cats: Category[], locale: Locale): CategoryOption[] {
  const out: CategoryOption[] = []
  for (const { parent, children } of groupByParent(cats)) {
    const pName = localeName(parent.translations, locale)
    out.push({ value: String(parent.id), label: pName })
    for (const c of children) {
      out.push({ value: String(c.id), label: childLabel(pName, localeName(c.translations, locale)) })
    }
  }
  return out
}

/**
 * Leaf options for assigning a product: childless top-levels as-is; for a parent with
 * children, its children ("Parent › Child") then the parent itself as "Parent › Other".
 */
export function leafOptions(cats: Category[], locale: Locale): CategoryOption[] {
  const out: CategoryOption[] = []
  for (const { parent, children } of groupByParent(cats)) {
    const pName = localeName(parent.translations, locale)
    if (children.length === 0) {
      out.push({ value: String(parent.id), label: pName })
      continue
    }
    for (const c of children) {
      out.push({ value: String(c.id), label: childLabel(pName, localeName(c.translations, locale)) })
    }
    out.push({ value: String(parent.id), label: childLabel(pName, otherLabel(locale)) })
  }
  return out
}

/** Display name for a category id: "Parent › Child" for children, plain name otherwise. */
export function categoryPathName(cats: Category[], id: number, locale: Locale): string | null {
  const c = cats.find(x => x.id === id)
  if (!c) return null
  const name = localeName(c.translations, locale)
  const rootId = rootIdOf(cats, id)
  if (rootId == null || rootId === id) return name
  const p = cats.find(x => x.id === rootId)
  return p ? childLabel(localeName(p.translations, locale), name) : name
}
