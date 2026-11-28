# Environnements Cintre

- **main** : production, https://cintre-nu.vercel.app. Ne fusionner que les versions testées.
- **dev** : branche de développement ; Vercel génère une URL Preview propre à la branche. Ne jamais y connecter la base production.
- Pour tester avec une base persistante plus tard, désactiver explicitement le mock et créer un projet Supabase dédié aux tests, exécuter `supabase/schema.sql` et `supabase/migrations/20261128_delivery.sql`, configurer uniquement les variables Preview de la branche dev (DATABASE_URL, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PUBLIC_URL). Les certificats Supabase sont vérifiés. Ne pas partager les clés du projet production. Pour les modifications suivantes, appliquer les migrations SQL d'abord sur dev et tester avant production.
- Les fonctionnalités livraison, QR et comptes sont testables localement avec `npm run dev`. Le pilote de livraison ne fait pas de débit, ne réserve pas de coursier et n'est proposé que par une boutique qui active volontairement ce service. Livraison à 5 € pour la première boutique puis 1,50 € par boutique supplémentaire, sans minimum d'achat. Le panier multi-boutiques crée un groupe de collecte distinct par boutique ; les frais réservés sont répartis entre les groupes et restent inchangés si une collecte est annulée. Adresse et téléphone sont réservés aux acteurs autorisés de la commande.
- Tests : `npm test`, `node --test test-vercel.mjs test-qr.mjs`.
- Le tableau de bord `#deliveries` est réservé aux administrateurs Cintre. Il centralise les commandes de livraison, la collecte des articles prêts et la confirmation de livraison. Les boutiques confirment uniquement la préparation ; les clients suivent leur statut.

## Mock en ligne (dev)

Les déploiements Vercel Preview de la branche dev utilisent SQLite en mémoire, sans connexion Supabase ni envoi réel. Les comptes fictifs client@cintre.demo, boutique1@cintre.demo, boutique2@cintre.demo, boutique3@cintre.demo et admin@cintre.demo ont le même mot de passe de démonstration : CintreDemo2026!. Les quatre livraisons fictives illustrent les étapes du tableau de bord. Les modifications et sessions sont temporaires et peuvent disparaître au redémarrage ou changement d’instance Vercel. Ne saisir aucune donnée personnelle réelle. Le déploiement Production conserve son backend PostgreSQL. Test : node --test test-mock.mjs.

## Pilotage et preuve
Appliquer aussi la migration supabase/migrations/20261128_operations.sql sur la base de test persistante avant toute fusion. Le livreur ne voit que ses collectes attribuées, sans accès au compte admin. Le client obtient un code de remise seulement après départ en livraison. La demande de remboursement ouvre un dossier manuel et ne déclenche aucun paiement. Les horaires sont des préférences, pas des créneaux garantis. Les promotions modifient les nouveaux prix de réservation ; vérifier les règles d'affichage des prix avant lancement. Un encart sponsor facultatif, clairement identifié, sans tracking ni interstitiel.

Le service de livraison est suspendu par défaut. Administration > Livraisons > Équipe, zones et sponsors permet de l’activer ou suspendre globalement. Le retrait reste disponible ; les commandes existantes ne sont pas annulées.
