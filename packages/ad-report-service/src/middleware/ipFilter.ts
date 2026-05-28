import type { Request, Response, NextFunction } from 'express';
import { isIP } from 'net';

function cidrMatch(ip: string, cidr: string): boolean {
  const [range, bits = '32'] = cidr.split('/');
  const mask = ~(2 ** (32 - Number(bits)) - 1);
  const ipNum = ip.split('.').reduce((acc, oct) => (acc << 8) + parseInt(oct, 10), 0);
  const rangeNum = range.split('.').reduce((acc, oct) => (acc << 8) + parseInt(oct, 10), 0);
  return (ipNum & mask) === (rangeNum & mask);
}

export function ipFilter(req: Request, res: Response, next: NextFunction) {
  const blacklist = (process.env.IP_BLACKLIST || '').split(',').filter(Boolean);
  const whitelist = (process.env.IP_WHITELIST || '').split(',').filter(Boolean);
  const clientIp = req.ip || '';

  // Check blacklist
  if (blacklist.length > 0) {
    const blocked = blacklist.some(entry => {
      if (entry.includes('/')) return cidrMatch(clientIp, entry);
      return entry === clientIp;
    });
    if (blocked) {
      return res.status(403).json({ code: 403, message: 'Forbidden' });
    }
  }

  // If whitelist is configured and non-empty, only allow listed IPs
  if (whitelist.length > 0) {
    const allowed = whitelist.some(entry => {
      if (entry.includes('/')) return cidrMatch(clientIp, entry);
      return entry === clientIp;
    });
    if (!allowed) {
      return res.status(403).json({ code: 403, message: 'Forbidden' });
    }
  }

  next();
}
