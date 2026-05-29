export interface RelationshipTypeOption {
  value: string;
  label_th: string;
  label_en: string;
}

export interface ParentLinkForm {
  parent_id: number;
  relationship_type: string;
  relationship_other?: string;
}

export interface StudentLinkForm {
  student_id: number;
  relationship_type: string;
  relationship_other?: string;
}

export function relationshipLabel(
  types: RelationshipTypeOption[],
  value: string,
  locale: "th" | "en",
  other?: string
): string {
  if (value === "other" && other?.trim()) return other.trim();
  const found = types.find((t) => t.value === value);
  if (!found) return value;
  return locale === "en" ? found.label_en : found.label_th;
}
