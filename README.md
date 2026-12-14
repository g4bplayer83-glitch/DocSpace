![DocSpace — Votre communauté, chez vous](docs/banner.svg)

# DocSpace

![Node.js 22 ou plus](https://img.shields.io/badge/Node.js-22%2B-267846)

[![Licence MIT](https://img.shields.io/badge/licence-MIT-64edd4)](LICENSE)
[![Dernière version](https://img.shields.io/github/v/release/g4bplayer83-glitch/DocSpace)](https://github.com/g4bplayer83-glitch/DocSpace/releases)

[English](README.en.md) · [Installation](docs/INSTALL.md) · [Feuille de route](ROADMAP.md) · [Contribuer](CONTRIBUTING.md) · [Sécurité](SECURITY.md)

**DocSpace est un espace de discussion auto-hébergé pour les petites communautés.** Ouvrez un salon vocal, partagez un fichier dans la conversation et invitez un ami à une partie de Pong depuis le même navigateur.

Le dépôt contient le serveur Node.js, le client Web et des outils de distribution de ressources. La version publique du serveur est indiquée dans [package.json](package.json). Les modules d’administration propres au site hébergé et les données de ses utilisateurs sont exclus de cette distribution.

## DocSpace Community · Aperçu de l’interface 3.8.0

Luna propose un tournoi samedi dans **#général**. Milo lui écrit en privé, puis ils se retrouvent dans **Vocal Gaming**. Quand Milo ouvre **Tetris Clash**, le panneau vocal reste accessible en bas à gauche.

![Quatre messages arrivent dans le salon, puis Milo ouvre ses messages privés, le vocal et l’arcade](docs/demo.gif)

[Salons](docs/salons.png) · [Messages privés](docs/messages.png) · [Vocal](docs/vocal.png) · [Arcade](docs/arcade.png)

Cette démonstration utilise deux comptes fictifs et des micros simulés. Pour essayer l’interface 3.8.0 avec le serveur communautaire 3.5.1, lancez ces commandes après `npm ci` dans PowerShell.

```powershell
$env:DOCSPACE_UI = '380'
npm start
```

Sous Linux ou macOS, utilisez `DOCSPACE_UI=380 npm start`. Pour retrouver l’interface stable, redémarrez sans cette variable. L’aperçu inclut les salons, les messages privés, le vocal et l’arcade. Les services spécifiques au site hébergé ne sont pas inclus.

Ce dépôt repart d’un instantané du projet. Son historique public commence le 14 décembre 2026.

## Essayer en local

Installez Git et Node.js 22 ou plus récent avec npm. Depuis un terminal, exécutez les commandes suivantes.

```sh
git clone --depth 1 https://github.com/g4bplayer83-glitch/DocSpace.git
cd DocSpace
npm ci
node --env-file=.env.example server.js
```

Ouvrez [localhost:8080](http://localhost:8080). Créez un compte de test, puis ouvrez une fenêtre privée pour en créer un second. Envoyez un message privé et vérifiez sa réception dans l’autre fenêtre. La route [health-lite](http://localhost:8080/health-lite) permet de contrôler que le serveur répond.

Pour conserver vos réglages, copiez `.env.example` dans `.env`, adaptez les valeurs puis utilisez `npm start`. Sous PowerShell, utilisez `Copy-Item .env.example .env` pour la première copie. Laissez le mode administrateur désactivé pour un essai local.

| Réglage | Usage |
| --- | --- |
| `HOST`, `PORT` | L’exemple écoute sur la machine locale, port 8080. |
| `DATA_DIR` | Stockage persistant des comptes, profils et messages. Par défaut, `data/`. |
| `UPLOAD_DIR` | Fichiers partagés. Par défaut, `uploads/`. Traitez leurs liens comme partageables. |
| `ADMIN_PASSWORD` | Mot de passe administrateur distinct, facultatif. |
| `GIPHY_API_KEY`, `YOUTUBE_API_KEY` | Intégrations facultatives. La sélection locale de GIF fonctionne sans clé. |

### Avec Docker

```sh
docker build -t docspace .
docker run --rm -p 127.0.0.1:8080:8080 -v docspace-data:/data docspace
```

Le volume conserve les données après l’arrêt du conteneur. Pour un déploiement distant, prévoyez HTTPS pour le microphone, la prise en charge des WebSockets et une sauvegarde privée du stockage.

## Mettre à jour un pack sans tout télécharger

Le nouvel [outil d’indexation](lib/resource-index.cjs) compare le contenu de chaque fichier par empreinte SHA-256. Par exemple, quand un seul bouton change dans un pack de 150 images, le client peut conserver les 149 autres.

Préparez deux ZIP avec les fichiers à la racine. Dans un terminal qui écrit en UTF-8, créez un index puis calculez les différences.

```sh
node scripts/resources.cjs ancien.zip > ancien-index.json
node scripts/resources.cjs nouveau.zip ancien-index.json
```

| Résultat | Signification |
| --- | --- |
| `download` | Fichiers à récupérer, position et longueur dans le ZIP courant |
| `reuse` | Fichiers identiques à conserver |
| `remove` | Anciens fichiers absents du nouveau pack |
| `bytes` | Octets compressés à transférer, hors index et en-têtes HTTP |

L’outil calcule un plan en lecture seule. Pour le mettre en œuvre, le client doit pouvoir demander des plages HTTP, vérifier les empreintes des fichiers décompressés et appliquer la mise à jour après validation. Utilisez des archives locales de confiance, limitées à 200 Mio compressés et 256 Mio décompressés.

## Développer

| Chemin | Responsabilité |
| --- | --- |
| [server.js](server.js) | Serveur HTTP, sessions et événements en temps réel |
| [lib/](lib/) | Catalogue, activités en ligne et index de ressources |
| [public/](public/) | Client Web, salons, voix et arcade |
| [tests/](tests/) | Parcours avec comptes temporaires, reconnexion, transferts et tests de l’interface |

```sh
npm run lint
npm test
node --test tests/resource-index.test.cjs
```

Le dernier appel isole les tests de l’index. Ils utilisent une archive synthétique. Les tests d’intégration couvrent notamment les messages privés, les invitations et les avatars.

## Premiers pas dans le projet

Consultez les [tâches pour débuter](https://github.com/g4bplayer83-glitch/DocSpace/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) ou proposez un cas de test. Chaque ticket décrit comment vérifier le résultat.

## Activité du dépôt

Du 30 novembre au 13 décembre 2026 inclus, GitHub Traffic a compté **27 clonages, dont 26 uniques**. Ce relevé agrégé inclut potentiellement des robots et des tâches automatisées. Il ne permet pas de compter les membres des communautés hébergées. [Méthode de mesure GitHub](https://docs.github.com/en/rest/metrics/traffic#get-repository-clones)

## Licence

Le code original de DocSpace est distribué sous [licence MIT](LICENSE). Consultez les [notes sur les composants tiers](docs/NOTICES.md) avant de redistribuer des ressources.
