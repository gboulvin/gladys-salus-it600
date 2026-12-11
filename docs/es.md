# Salus iT600

Controle sus termostatos, enchufes y persianas Salus iT600 desde Gladys, mediante la pasarela UGE600. Todo funciona **en local**: sin cuenta en la nube, nada sale de su red.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Salus iT600** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

1. Asigne a la pasarela UGE600 una dirección IP fija en su router y active su **modo WiFi local** en la aplicación Salus.
2. En la pestaña **Configuración**, introduzca la **dirección IP** y el **EUID** impreso bajo la pasarela (16 caracteres). El EUID sirve para derivar la clave que cifra la API local.
3. Si lo desea, cambie el intervalo de actualización (mínimo 60 segundos).
4. Haga clic en **Probar la conexión con la pasarela**: se indica cuántos dispositivos se han encontrado.
5. En Gladys, abra la pestaña de descubrimiento de la integración y añada los dispositivos que quiera.

## Dispositivos

| Dispositivo Salus                     | Funciones en Gladys                                                                                                     |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Termostato (TH, RT, TRV, Quantum)     | Temperatura, consigna (pasos de 0,5 °C), calefacción activada (on = programa, off = apagado), calentando (solo lectura) |
| Enchufe / relé (SP600, SPE600, SR600) | Encendido/Apagado                                                                                                       |
| Persiana (RS600)                      | Posición, de 0 % (cerrada) a 100 % (abierta)                                                                            |

## Escenas y paneles

- **Disparadores**: _Calefacción iniciada o detenida_ (variables: calefacción, temperatura) y _Dispositivo sin conexión_ (variable: nombre). Se pueden filtrar por dispositivo.
- **Acciones**: _Ajustar la consigna de un termostato_ (salida: consigna aplicada) y _Actualizar la pasarela ahora_ (salida: dispositivos leídos).
- **Widget** _Resumen Salus_: conexión de la pasarela, número de dispositivos, estado de la calefacción, temperaturas en directo y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-salus-it600/issues). Referencia del protocolo: la [integración Salus de Home Assistant](https://github.com/epoplavskis/homeassistant_salus).
