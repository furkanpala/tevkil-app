export const JOB_TYPES = ["durusma", "ifade", "kalem", "diger"] as const;
export type JobType = (typeof JOB_TYPES)[number];

export const JOB_TYPE_LABELS: Record<JobType, string> = {
  durusma: "Duruşma",
  ifade: "İfade",
  kalem: "Kalem / Evrak",
  diger: "Diğer",
};

// Stajyer avukatlar yalnızca 'kalem' işlerine başvurabilir.
export const STAJYER_ELIGIBLE_TYPES: readonly JobType[] = ["kalem"];

export const JOB_STATUS_LABELS: Record<string, string> = {
  open: "Açık",
  pending_payment: "Ödeme Bekliyor",
  assigned: "Atandı",
  completed: "Tamamlandı",
  cancelled: "İptal",
};
