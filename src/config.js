// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. DEFAULT_CONFIG mirrors the manifest defaults.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // IP address (or host name) of the UGE600 gateway on the home network.
  gateway_host: '',
  // EUID printed under the gateway: it derives the encryption key.
  gateway_euid: '',
  // Seconds between two reads of the gateway. Gladys polls once a minute:
  // slower intervals are applied by skipping polls.
  poll_frequency: 60,
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    gateway_host: String(raw.gateway_host ?? '').trim(),
    // Accept the EUID as typed on the label, with spaces or dashes.
    gateway_euid: String(raw.gateway_euid ?? '')
      .replace(/[\s:-]/g, '')
      .trim(),
    poll_frequency: Number.isFinite(poll) ? Math.max(60, poll) : DEFAULT_CONFIG.poll_frequency,
  };
}
