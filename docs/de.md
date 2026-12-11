# Salus iT600

Steuern Sie Ihre Salus-iT600-Thermostate, Steckdosen und Rollläden aus Gladys über das UGE600-Gateway. Alles läuft **lokal**: kein Cloud-Konto, nichts verlässt Ihr Netzwerk.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Salus iT600** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

1. Vergeben Sie dem UGE600-Gateway im Router eine feste IP-Adresse und aktivieren Sie in der Salus-App den **lokalen WLAN-Modus**.
2. Geben Sie im Reiter **Konfiguration** die **IP-Adresse** und die auf der Unterseite des Gateways aufgedruckte **EUID** (16 Zeichen) ein. Aus der EUID wird der Schlüssel der lokalen API abgeleitet.
3. Ändern Sie bei Bedarf das Aktualisierungsintervall (mindestens 60 Sekunden).
4. Klicken Sie auf **Gateway-Verbindung testen**: Die Anzahl der gefundenen Geräte wird angezeigt.
5. Öffnen Sie in Gladys den Erkennungs-Reiter der Integration und fügen Sie die gewünschten Geräte hinzu.

## Geräte

| Salus-Gerät                               | Gladys-Funktionen                                                                                             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Thermostat (TH, RT, TRV, Quantum)         | Temperatur, Solltemperatur (0,5-°C-Schritte), Heizung aktiviert (an = Zeitplan, aus = aus), Heizt (nur lesen) |
| Steckdose / Relais (SP600, SPE600, SR600) | Ein/Aus                                                                                                       |
| Rollladen (RS600)                         | Position, 0 % geschlossen bis 100 % offen                                                                     |

## Szenen und Dashboards

- **Auslöser**: _Heizung gestartet oder gestoppt_ (Variablen: Heizung, Temperatur) und _Gerät offline_ (Variable: Name). Nach Gerät filterbar.
- **Aktionen**: _Solltemperatur eines Thermostats einstellen_ (Ausgabe: angewendeter Sollwert) und _Gateway jetzt aktualisieren_ (Ausgabe: gelesene Geräte).
- **Widget** _Salus-Übersicht_: Gateway-Verbindung, Gerätezahl, Heizungszustand, Raumtemperaturen live und eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-salus-it600/issues). Protokollreferenz: die [Salus-Integration für Home Assistant](https://github.com/epoplavskis/homeassistant_salus).
