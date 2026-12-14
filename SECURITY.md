# Sécurité et confidentialité

En cas de vulnérabilité ou de données exposées, contactez le mainteneur en privé. Utilisez [le signalement privé GitHub](https://github.com/g4bplayer83-glitch/DocSpace/security/advisories/new) si cette fonction est disponible. À défaut, demandez un canal privé au mainteneur sans publier de détails techniques.

Précisez la version, les conditions de reproduction sur une instance de test et l’impact. Remplacez les comptes par des exemples fictifs. Ne joignez aucun message réel, jeton, fichier de configuration ou export de production.

## Exploitation

- Conservez les secrets hors du dépôt et les données hors de `public/`.
- Réservez un répertoire privé aux sauvegardes. Une copie du dépôt Git ne sauvegarde pas les données du serveur.
- Si une clé est publiée, révoquez-la et remplacez-la. Supprimer le fichier de la branche courante laisse les anciennes versions dans l’historique.
