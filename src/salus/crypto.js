// -----------------------------------------------------------------------------
// Encryption of the gateway's local API.
//
// The UGE600 gateway speaks plain HTTP, but every body is encrypted with
// AES-256-CBC: the key is derived from the gateway EUID (printed under the
// gateway), the IV is a constant of the firmware. These values come from the
// reverse-engineered protocol shared by pyit600 and the Home Assistant
// integration "Salus iT600".
// -----------------------------------------------------------------------------

import { createCipheriv, createDecipheriv, createHash } from 'node:crypto';

const IV = Buffer.from('88a6b0795d85dbfce6e0b3e9a629654b', 'hex');

export class IT600Encryptor {
  /**
   * @param {string} euid gateway EUID (e.g. "001E5E0D32906128")
   */
  constructor(euid) {
    // MD5 gives 16 bytes, padded with 16 zeros to a 256-bit key.
    this.key = Buffer.concat([
      createHash('md5')
        .update(`Salus-${String(euid).toLowerCase()}`, 'utf8')
        .digest(),
      Buffer.alloc(16),
    ]);
  }

  /** @param {string} plain @returns {Buffer} */
  encrypt(plain) {
    const cipher = createCipheriv('aes-256-cbc', this.key, IV);
    return Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  }

  /** @param {Buffer|Uint8Array} cypher @returns {string} */
  decrypt(cypher) {
    const decipher = createDecipheriv('aes-256-cbc', this.key, IV);
    return Buffer.concat([decipher.update(cypher), decipher.final()]).toString('utf8');
  }
}
