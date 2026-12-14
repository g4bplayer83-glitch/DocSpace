# Contribuer à DocSpace

1. Reproduisez le problème sur une instance locale avec des comptes fictifs. Indiquez la version de Node.js, le navigateur, les étapes, le résultat obtenu et le résultat attendu.
2. Créez une branche pour une modification ciblée. Ajoutez un test qui reproduit le problème dans `tests/`. Pour une évolution visuelle, joignez une capture avec des noms fictifs.
3. Lancez `npm run lint` et `npm test`. Pour les transferts, vérifiez aussi les cas où aucun fichier ne change et où un fichier est corrompu.
4. Relisez `git diff --cached` avant de valider. Excluez les données de comptes, les conversations, les fichiers envoyés et les identifiants de connexion.
5. Dans la pull request, expliquez le changement visible, les tests effectués et toute migration nécessaire.

Pour une faille ou une exposition de données, consultez [la procédure de sécurité](SECURITY.md).


## Première contribution

Choisissez un [ticket accessible](https://github.com/g4bplayer83-glitch/DocSpace/labels/good%20first%20issue), puis indiquez le cas que vous allez traiter. Une correction de documentation peut être validée en suivant les étapes sur une installation neuve.

Après avoir sélectionné vos fichiers avec Git, exécutez `node scripts/check-public.cjs` et relisez `git diff --cached`. Le script contrôle les noms de fichiers suivis. La vérification du contenu reste nécessaire.

## Protection locale

Après clonage, lancez **git config core.hooksPath .githooks** pour contrôler les fichiers indexés et plusieurs formats de clés avant chaque commit. Relisez aussi le diff complet avant publication.

Le modèle GitHub Actions est dans docs/verify.yml. Pour activer les tests sur un fork, copiez-le dans .github/workflows/verify.yml. En local, lancez npm run lint puis npm test.
