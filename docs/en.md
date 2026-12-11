# Salus iT600

Control your Salus iT600 thermostats, smart plugs and roller shutters from Gladys, through the UGE600 gateway. Everything runs **locally**: no cloud account, nothing leaves your network.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Salus iT600** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

1. Give the UGE600 gateway a fixed IP address in your router, and enable its **Local WiFi mode** in the Salus app.
2. In the **Configuration** tab, enter the **IP address** and the **EUID** printed under the gateway (16 characters). The EUID derives the key that encrypts the local API.
3. Optionally change the refresh interval (60 seconds minimum).
4. Click **Test the gateway connection**: it tells how many devices were found.
5. In Gladys, open the integration's discovery tab and add the devices you want.

## Devices

| Salus device                        | Gladys features                                                                                                 |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Thermostat (TH, RT, TRV, Quantum)   | Temperature, target temperature (0.5 °C steps), heating enabled (on = schedule, off = off), heating (read-only) |
| Plug / relay (SP600, SPE600, SR600) | On/Off                                                                                                          |
| Roller shutter (RS600)              | Position, 0 % closed to 100 % open                                                                              |

## Scenes and dashboards

- **Triggers**: _Heating started or stopped_ (variables: heating, temperature) and _Device offline_ (variable: name). Both can be filtered by device.
- **Actions**: _Set a thermostat's target temperature_ (output: applied setpoint) and _Refresh the gateway now_ (output: devices read).
- **Widget** _Salus overview_: gateway connection, number of devices, heating state, live room temperatures and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-salus-it600/issues). Protocol reference: the [Home Assistant Salus integration](https://github.com/epoplavskis/homeassistant_salus).
