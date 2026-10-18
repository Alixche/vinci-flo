# Mes heures

Suivi des heures de travail, des paniers, des astreintes et estimation de la paie du mois.

## Lancer l’application

- Le plus simple : ouvrir `index.html` dans un navigateur (double-clic).
- Dans VS Code : installer l’extension **Live Server**, clic droit sur `index.html` puis « Open with Live Server ».

Les données sont enregistrées dans le navigateur (localStorage). Elles restent sur l’appareil et dans le navigateur utilisés.

## Organisation

```
mes-heures/
├── index.html        Structure des 3 écrans et de la navigation
├── manifest.json     Nom, icônes et couleurs de l’application installée
├── sw.js             Service worker : copie de l’appli pour le hors ligne
├── css/style.css     Mise en page, couleurs (clair et sombre), mobile
└── js/
    ├── utils.js      Constantes, formats, dates, jours fériés, notification
    ├── calculs.js    Heures jour/nuit, paniers, période de paie, objectif
    ├── stockage.js   État de l’application et sauvegarde localStorage
    ├── journee.js    Écran Journée (saisie des activités)
    ├── mois.js       Écran Mois (récapitulatif, calendrier)
    ├── reglages.js   Écran Réglages
    ├── exports.js    Exports PDF, Excel, CSV
    └── app.js        Bandeau, navigation, démarrage
├── lib/              jsPDF, jsPDF-AutoTable, SheetJS (exports)
├── fonts/            Polices Barlow et Barlow Condensed
└── icons/            Icônes de l’application
```

## Mise à jour

Après toute modification, augmenter `VERSION` dans `sw.js` (ex. `mes-heures-v2`),
sinon les téléphones garderont l’ancienne version en cache.

Les scripts sont chargés dans cet ordre dans `index.html` et partagent les mêmes variables globales : ne pas changer l’ordre.