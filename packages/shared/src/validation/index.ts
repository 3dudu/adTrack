// Shared validation utilities for device identifiers and data formats

const IDFA_REGEX = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/i;
const GAID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OAID_REGEX = /^[0-9a-f]{32}$/i;

export function isValidIdfa(value: string): boolean {
  return IDFA_REGEX.test(value);
}

export function isValidGaid(value: string): boolean {
  return GAID_REGEX.test(value);
}

export function isValidOaid(value: string): boolean {
  return OAID_REGEX.test(value);
}

export function isValidDeviceId(type: string, value: string): boolean {
  switch (type) {
    case 'idfa':
    case 'device_idfa':
      return isValidIdfa(value);
    case 'gaid':
    case 'device_gaid':
      return isValidGaid(value);
    case 'oaid':
    case 'device_oaid':
      return isValidOaid(value);
    default:
      return false;
  }
}
