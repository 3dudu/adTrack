export function toUnixSeconds(d: Date): number {
  return Math.floor(d.getTime() / 1000);
}

export function now(): Date {
  return new Date();
}

export function buildDeviceConditions(record: {
  device_idfa?: string | null;
  device_gaid?: string | null;
  device_oaid?: string | null;
}): Array<{ field: string; value: string }> {
  const conditions: Array<{ field: string; value: string }> = [];
  if (record.device_idfa) conditions.push({ field: 'device_idfa', value: record.device_idfa });
  if (record.device_gaid) conditions.push({ field: 'device_gaid', value: record.device_gaid });
  if (record.device_oaid) conditions.push({ field: 'device_oaid', value: record.device_oaid });
  return conditions;
}

export function buildDeviceWhereClause(conditions: Array<{ field: string; value: string }>): string {
  return conditions.map(c => `${c.field} = ?`).join(' OR ');
}

export function buildDeviceWhereParams(conditions: Array<{ field: string; value: string }>): string[] {
  return conditions.map(c => c.value);
}
