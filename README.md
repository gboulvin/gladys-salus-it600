# Salus iT600

Salus iT600 thermostats via gateway: temperature, setpoint, mode, plugs and shutters

_Intégration Salus iT600 pour Gladys Assistant._

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

> Status: in development. Follow the progress in the [issues](https://github.com/gboulvin/gladys-salus-it600/issues).

## Install

From Gladys: **Integrations** → external integrations store → **Salus iT600** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-salus-it600 · Open in a codespace: https://codespaces.new/gboulvin/gladys-salus-it600

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-salus-it600:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
