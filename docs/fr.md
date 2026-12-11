# Salus iT600

Pilotez vos thermostats, prises connectées et volets roulants Salus iT600 depuis Gladys, via la passerelle UGE600. Tout fonctionne **en local** : aucun compte cloud, rien ne quitte votre réseau.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Salus iT600** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

1. Donnez à la passerelle UGE600 une adresse IP fixe dans votre box, et activez son **mode WiFi local** dans l'application Salus.
2. Dans l'onglet **Configuration**, saisissez l'**adresse IP** et l'**EUID** imprimé sous la passerelle (16 caractères). L'EUID sert à dériver la clé qui chiffre l'API locale.
3. Au besoin, changez l'intervalle de rafraîchissement (60 secondes minimum).
4. Cliquez sur **Tester la connexion à la passerelle** : le nombre d'appareils trouvés s'affiche.
5. Dans Gladys, ouvrez l'onglet de découverte de l'intégration et ajoutez les appareils voulus.

## Appareils

| Appareil Salus                        | Fonctions Gladys                                                                                                        |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Thermostat (TH, RT, TRV, Quantum)     | Température, consigne (pas de 0,5 °C), chauffage activé (on = programme, off = arrêt), chauffe en cours (lecture seule) |
| Prise / relais (SP600, SPE600, SR600) | Marche/Arrêt                                                                                                            |
| Volet roulant (RS600)                 | Position, de 0 % (fermé) à 100 % (ouvert)                                                                               |

## Scènes et tableaux de bord

- **Déclencheurs** : _Chauffage démarré ou arrêté_ (variables : chauffage, température) et _Appareil hors ligne_ (variable : nom). Filtrables par appareil.
- **Actions** : _Régler la consigne d'un thermostat_ (sortie : consigne appliquée) et _Actualiser la passerelle maintenant_ (sortie : appareils lus).
- **Widget** _Vue d'ensemble Salus_ : connexion de la passerelle, nombre d'appareils, état du chauffage, températures en direct et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-salus-it600/issues). Référence du protocole : l'[intégration Salus de Home Assistant](https://github.com/epoplavskis/homeassistant_salus).
