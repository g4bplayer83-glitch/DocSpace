# Installer DocSpace

Utilisez Node.js 22 ou plus récent, npm et Git. Pour essayer une version publiée, vous pouvez aussi extraire son archive GitHub puis ouvrir un terminal dans le dossier contenant `package.json`.

## Windows avec PowerShell

```powershell
git clone --depth 1 https://github.com/g4bplayer83-glitch/DocSpace.git
Set-Location DocSpace
npm.cmd ci
Copy-Item .env.example .env
npm.cmd start
```

## Linux

```sh
git clone --depth 1 https://github.com/g4bplayer83-glitch/DocSpace.git
cd DocSpace
npm ci
cp -n .env.example .env
npm start
```

Copiez le modèle une seule fois, sur une installation neuve. Conservez votre configuration existante lors des mises à jour.

## Docker

Depuis la racine du dépôt, avec Docker en cours d’exécution, lancez ces commandes.

```sh
docker build -t docspace .
docker run --rm --name docspace -p 127.0.0.1:8080:8080 -v docspace-data:/data docspace
```

Le volume nommé conserve les données après l’arrêt du conteneur. Pour relancer le service, répétez la commande `docker run` avec le même volume.

## Vérifier et mettre à jour

1. Vérifiez que [health-lite](http://localhost:8080/health-lite) répond, puis ouvrez [DocSpace](http://localhost:8080).
2. Créez deux comptes fictifs dans deux profils de navigateur. Échangez un message puis rechargez la page.
3. Avant de changer de version, arrêtez le service et sauvegardez en privé la configuration, les données et les fichiers envoyés. Conservez les mêmes chemins ou le même volume.
4. Installez les dépendances depuis le nouveau fichier de verrouillage ou reconstruisez l’image Docker. Relancez le service et vérifiez que les messages de test sont toujours là.

Le mode fichiers fonctionne sans Firebase. Si vous avez choisi Firebase, testez la connexion à votre propre environnement de préproduction avant une mise à jour. Pour l’accès distant, consultez [SECURITY.md](../SECURITY.md).
