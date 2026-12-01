/*
 * Network hardening for hosts without working IPv6 (Tencent Cloud and
 * friends). DNS answers for WhatsApp carry AAAA records first; Node then
 * picks IPv6, which dies instantly, and the socket closes before the
 * handshake - it looks exactly like "connection lost (unknown)" with no
 * error. Force IPv4 for name resolution and turn off family auto-selection.
 */

import dns from 'node:dns';
import net from 'node:net';

dns.setDefaultResultOrder('ipv4first');
try {
  net.setDefaultAutoSelectFamily(false);
} catch {
  // older Node: the flag does not exist, ipv4first above is enough
}
