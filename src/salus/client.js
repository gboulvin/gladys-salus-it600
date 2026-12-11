// -----------------------------------------------------------------------------
// Client of the Salus UGE600 gateway local API.
//
//   POST http://<host>:<port>/deviceid/read   {"requestAttr":"readall"}
//   POST http://<host>:<port>/deviceid/read   {"requestAttr":"deviceid","id":[{"data":...}]}
//   POST http://<host>:<port>/deviceid/write  {"requestAttr":"write","id":[{"data":..., <cluster>:{...}}]}
//
// Requests are serialized: the gateway is a small embedded box that answers
// badly to parallel calls. `fetchImpl` is injectable so the tests never touch
// the network.
// -----------------------------------------------------------------------------

import { IT600Encryptor } from './crypto.js';

export class SalusGatewayError extends Error {}

export class SalusClient {
  constructor({ host, euid, port = 80, timeoutMs = 5000, fetchImpl = globalThis.fetch }) {
    this.host = host;
    this.port = port;
    this.timeoutMs = timeoutMs;
    this.fetchImpl = fetchImpl;
    this.encryptor = new IT600Encryptor(euid);
    this.queue = Promise.resolve();
  }

  request(command, body) {
    const run = () => this.#request(command, body);
    // Keep the chain alive whatever the outcome of the previous request.
    const result = this.queue.then(run, run);
    this.queue = result.catch(() => {});
    return result;
  }

  async #request(command, body) {
    const url = `http://${this.host}:${this.port}/deviceid/${command}`;
    let response;
    try {
      response = await this.fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: this.encryptor.encrypt(JSON.stringify(body)),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new SalusGatewayError(`Gateway unreachable at ${this.host}: ${err.message}`);
    }
    let json;
    try {
      const bytes = new Uint8Array(await response.arrayBuffer());
      json = JSON.parse(this.encryptor.decrypt(bytes));
    } catch {
      // A wrong EUID derives a wrong key: the padding check fails.
      throw new SalusGatewayError('Unreadable gateway answer: check the gateway EUID.');
    }
    if (json.status !== 'success') {
      throw new SalusGatewayError(`Gateway refused the request (status "${json.status}").`);
    }
    return json;
  }

  /** Every device known by the gateway, as raw objects. */
  async readAll() {
    const all = await this.request('read', { requestAttr: 'readall' });
    return all.id ?? [];
  }

  /** Fresh raw state of the given raw devices (the objects returned by readAll). */
  async readDevices(devices) {
    if (devices.length === 0) {
      return [];
    }
    const status = await this.request('read', {
      requestAttr: 'deviceid',
      id: devices.map((device) => ({ data: device.data })),
    });
    return status.id ?? [];
  }

  /** Write a cluster payload, e.g. { sOnOffS: { SetOnOff: 1 } }, to a device. */
  async write(data, payload) {
    await this.request('write', { requestAttr: 'write', id: [{ data, ...payload }] });
  }
}
