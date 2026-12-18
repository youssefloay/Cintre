# Cintre — v0.2.1, pilote MVP + fonctionnalités V2

Marketplace locale de friperies à Montpellier. Design vintage moderne validé : crème, olive, terracotta et déclinaison sombre. Client, friperie, administrateur. Web, Android en PWA et projet iOS/iPadOS.

## Déploiement Vercel + Supabase (v0.2.1)

Le frontend public reste inchangé. Vercel sert les fichiers de `public/` et le handler serverless `api/handler.mjs` utilise PostgreSQL. Le serveur SQLite d'origine est conservé uniquement pour les tests et le mode démo local.

1. Dans Supabase > SQL Editor, exécuter `supabase/schema.sql` une fois. Le fichier crée les tables privées avec RLS, retire les accès directs anon/authenticated et crée le bucket public des photos d'annonces. Aucune donnée démo ou ancienne base SQLite n'est importée.
2. Dans Supabase > Connect, choisir **Transaction pooler** (port 6543). Copier l'URL de connexion, renseigner le mot de passe de la base, encoder les caractères spéciaux du mot de passe dans l'URL, et ajouter `?sslmode=require` si absent.
3. Dans Vercel > Settings > Environment Variables, configurer `DATABASE_URL`, `SUPABASE_URL` (URL du projet), `SUPABASE_SERVICE_ROLE_KEY` (clé Secret Supabase moderne sb_secret_…, server-only (ou legacy service_role)), `PUBLIC_URL` (origine HTTPS sans slash final) et `CRON_SECRET` (aléatoire). Ne pas publier ces secrets dans Git. Optionnel : `RESEND_API_KEY`, `EMAIL_FROM`.
4. Vercel : framework Other, root directory racine du dépôt, Node 22, build/output depuis `vercel.json`. Redéployer après ajout des variables.
5. Créer un compte client avec une adresse dédiée admin via l'interface, puis promote ce compte depuis SQL Editor : `UPDATE public.users SET role='admin' WHERE email='adresse-admin-exacte';`. Ne jamais promouvoir un compte non contrôlé par l'équipe.
6. Vérifier catalogue, inscription, validation boutique, upload photo, réservation, annulation et retrait. La base est initialement vide. L'authentification conserve les sessions et mots de passe hachés Cintre ; migration vers Supabase Auth/Google/Apple non incluse. Les paiements restent désactivés. Vercel Cron est quotidien sur cette configuration ; expiration opportuniste par requête, envoi des e-mails lors des mutations et cron si Resend est configuré.

La version locale se lance toujours via `npm run dev`. Les tests historiques portent sur SQLite ; le handler Vercel a été vérifié localement hors connexion à PostgreSQL. La validation en conditions réelles avec Supabase est obligatoire avant le pilote commercial.

## Démarrer sur Mac, Windows ou Linux

Prérequis : Node.js 22.13+ (Node 24 LTS recommandé). Aucun paquet npm à installer pour le serveur et l'interface.

```sh
npm run dev
```

Ouvrir http://127.0.0.1:3000. Sur Mac, le fichier `start-demo.command` lance aussi le serveur depuis le dossier extrait.
Le mode démo crée une base SQLite persistante dans `data/`. Trois boutiques et six articles fictifs illustrent le parcours. Les photos sont des illustrations générées à titre de démonstration, pas des annonces de vraies boutiques.

### Comptes de démonstration

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Client | client@cintre.demo | CintreDemo2026! |
| Boutique A | boutique1@cintre.demo | CintreDemo2026! |
| Boutique B | boutique2@cintre.demo | CintreDemo2026! |
| Boutique C | boutique3@cintre.demo | CintreDemo2026! |
| Admin | admin@cintre.demo | CintreDemo2026! |

Le formulaire de connexion propose aussi les raccourcis démo. **Ne jamais publier la base ou le mode démo.** Lancer un environnement production avec une base vierge, un administrateur privé et DEMO désactivé.

## Parcours de test

1. Ouvre une fiche, connecte-toi comme client, réserve une pièce.
2. La pièce passe en « Réservé ». Le bon de retrait contient un code unique et un QR code. Une deuxième réservation de la même pièce est refusée.
3. Connecte-toi comme propriétaire de la boutique correspondant à la pièce. Renseigne le code de retrait, confirme : la pièce passe en « Vendu ».
4. Crée une nouvelle friperie, puis valide-la depuis l'administration.
5. Dans les préférences, bascule le thème et la langue, active le contraste élevé, grossis le texte et sélectionne une palette adaptée au daltonisme.

```sh
npm test
```

Les tests utilisent une base temporaire et la vraie logique de l'API. Dans un environnement restreint, ils invoquent directement le gestionnaire HTTP : aucun port d'écoute n'est nécessaire. Ce ne sont pas des tests visuels sur navigateur ni une certification de sécurité/accessibilité.

## Architecture

- Interface web sans framework ni CDN : HTML, CSS, modules JavaScript, navigation côté client.
- API Node et SQLite (WAL, transactions immédiates, index, sessions HTTP-only, mots de passe hachés avec scrypt). Aucun accès inter-boutiques dans les routes de gestion.
- Photos compressées sur l'appareil, fichiers séparés de la base, chargement différé.
- PWA : manifeste, icônes, Service Worker et shell mis en cache ; API et données privées non mises en cache par le Service Worker. Les réservations déjà consultées peuvent être relues dans la même session hors connexion.
- Architecture pilote mono-instance, migrable vers PostgreSQL/Supabase pour plusieurs instances, utilisateurs et boutiques en production. Ce choix évite des dépendances et des connexions externes pour la première version locale.
- SwiftUI + WKWebView : projet Xcode natif autonome compatible iPhone/iPad, partage le même backend HTTPS. Pas d'installation de Capacitor nécessaire.

## Mode swipe (découverte)

Parcours `#swipe` : une carte en haut de l'accueil ouvre le paquet de pièces à découvrir (à partir de 4 pièces jamais vues ; en dessous, un bloc « Nouveautés » sans swipe, et « Reprendre · N pièces restantes » si une session est en cours).

- Droite : garder (ajout aux favoris). Gauche : passer (la pièce sort du paquet 30 jours, elle reste au catalogue). Haut ou appui sur la carte : fiche. Appui long : photo en grand. Réserver reste sur la fiche, jamais sur un geste.
- Annuler : un seul niveau, sur le dernier geste, tant que la carte suivante n'a pas été swipée. Clavier : flèches gauche/droite, Entrée (fiche), Échap (sortir).
- Le paquet ne contient que des pièces disponibles des boutiques validées, hors favoris, hors pièces passées depuis moins de 30 jours ; tri par nouveauté, puis par distance quand la position est connue (rayon 4 km, « Élargir la zone » à la fin du paquet).
- Stockage : table `swipes(user,item,action,created)` avec `action` = `keep` | `pass` | `seen`. Migration `supabase/migrations/20261218_swipe.sql` (à appliquer sur la base avant déploiement) ; le handler PostgreSQL crée aussi la table au premier appel.
- API : `GET /api/swipe` renvoie `{deck, unseen, remaining, resumed}` ; `POST /api/swipe` avec `{item, action}` et, pour annuler, `{item, action:'undo', unfavorite:true|false}`. Réservé aux comptes client.

## Déploiement web / Android

Copier `.env.example` en `.env`, définir le domaine HTTPS et un mot de passe admin inédit. Le processus peut être lancé avec `node --env-file=.env server.mjs`.

Le Dockerfile est fourni pour un VPS/hébergeur de conteneurs compatible volumes persistants. En production, utiliser HTTPS derrière un reverse proxy, volume durable pour `data/`, sauvegardes régulières vérifiées et surveillance. Ne pas exposer le port interne directement sur Internet. Le backend n'est pas adapté tel quel au serverless éphémère. Migrer vers Postgres pour une haute disponibilité.

Android : ouvrir l'adresse HTTPS dans Chrome, puis choisir « Installer » ou « Ajouter à l'écran d'accueil ». Tablettes et ordinateurs : même adresse et mise en page responsive. Localhost permet de tester le manifeste et le service worker sur ordinateur.

## iPhone et iPad

1. Ouvrir `ios/Cintre.xcodeproj` dans Xcode.
2. Dans le target Cintre > Build Settings, définir `CINTRE_BASE_URL` avec l'adresse HTTPS réelle du site.
3. Dans Signing & Capabilities, choisir une équipe Apple et un Bundle Identifier disponible.
4. Lancer sur un appareil relié à Xcode, puis Product > Archive. Exporter selon le profil de signature autorisé (Development, Ad Hoc, TestFlight/App Store).
5. Vérifier caméra/photos, géolocalisation, paiement et accessibilité sur appareil réel.

Le code Swift a passé la vérification de types avec le SDK iOS. Le build Xcode complet a rencontré une restriction d'écriture de cache dans l'environnement de développement et aucun certificat Apple n'était disponible. **Aucun IPA installable ni publication sur les stores n'est inclus.** Une enveloppe WebView seule ne garantit pas l'acceptation App Store ; compléter les fonctionnalités natives et effectuer la revue Apple avant soumission.

## État des fonctionnalités

| Domaine | Inclus et testable localement | À configurer / compléter |
|---|---|---|
| Comptes | Inscription, connexion, rôles, validation friperie, collaborateurs vendeurs, préférences, données exportables, suppression client, vérification et reset par jeton | Fournisseur e-mail réel, connexions Google/Apple, parcours de modification de droits avancés |
| Catalogue | Photos, prix, taille, état, indices, recherche tolérante aux fautes, catégories, filtres, prix et pagination, favoris, alertes | Carte cartographique complète, guide tailles détaillé, recommandations avancées |
| Fiche | Plusieurs photos, mesures, disponibilité, partage, signalement, autres pièces, itinéraire | Zoom avancé, traduction des annonces des boutiques (texte libre), données marques |
| Réservations | Transactions, 24 h, codes/QR, limite 3, expiration, annulation, historique, panier multi-boutiques, créneau souhaité dans les 24 h, résultat boutique (récupéré / essayé / non présenté), blocage 7 j après 2 non-présentations, rappels, agenda ICS | Créneaux par boutique avec capacité et contraintes horaires, lecture QR via caméra dédiée |
| Paiements | Paiement sur place ; démarrage expérimental Stripe Connect/Checkout et webhook signés, **désactivé par défaut** | Identifiants et compte Stripe, flux remboursement/annulation/échec, rapprochement, reçus, test de bout en bout, Apple/Google Pay ; ne pas activer en production avant ces vérifications |
| Boutiques | Gestion profil, articles, compression photos, statut, retrait, CSV, duplication simple, copie Vinted, stats, collaborateurs | Suggestion IA à partir des photos, horaires exceptionnels structurés, import avancé |
| Admin | Validation, refus, blocage, modération, listes, recherche, journal d'actions | Catégories dynamiques, tableaux d'abus et support approfondis |
| Notifications | Boîte de notifications, alertes et file d'e-mails, rappels, préférences par compte | Resend et domaine validé, notifications push fermées / SMS |
| Qualité | Thèmes, FR/EN, tailles de texte, contraste, motion, palettes daltonisme, responsive, PWA | Audit WCAG 2.2 AA, VoiceOver/TalkBack réels, Lighthouse, tests E2E, supervision, sauvegardes et RGPD validé |

Les textes légaux sont des brouillons de pilote et doivent être personnalisés, révisés et validés avant ouverture publique. Ne pas considérer la version comme certifiée conforme ou prête à traiter de vrais paiements.

## Intégrations

- **Resend** : définir RESEND_API_KEY, EMAIL_FROM et PUBLIC_URL ; le serveur traite la file des messages toutes les minutes.
- **Stripe** : conserver ENABLE_STRIPE=0 jusqu'à la mise en place et la validation des flux de paiement et de remboursement. Les endpoints de démarrage sont fournis en tant que base technique, mais n'ont pas exécuté de transaction réelle. L'URL webhook est `/api/stripe/webhook`.
- **Production** : activer la surveillance des erreurs, planifier les sauvegardes SQLite en cohérence (ou migration Postgres), configurer le support et les documents réels, analyser les tests sur navigateurs et appareils et approfondir les protections anti-abus.

## Performance

Le shell JS + CSS est d'environ 70 Ko avant gzip. Les six photos WebP du catalogue de démonstration pèsent environ 200 Ko ensemble. Le serveur applique gzip sur les ressources textuelles et une mise en cache pour les images. Ces poids sont mesurés ; les objectifs de chargement < 2 s et 60 FPS doivent être confirmés sur plusieurs appareils et réseaux réels avec Lighthouse et des mesures terrain. Aucun résultat de benchmark en navigateur n'est revendiqué.

## Notifications push

### Web / PWA (v1)
- Notifications push web (service worker + Push API, cles VAPID) : chaque evenement important (reservation, rappel de retrait, liste d'attente, message du chat client-boutique) envoie une notification in-app (cloche) et une notification push.
- iPhone : le push web PWA exige que l'app soit ajoutee a l'ecran d'accueil (iOS 16.4+). Android : fonctionne directement dans le navigateur.
- Activation par l'utilisateur depuis Reglages > Notifications.

### App iOS native (v2, apres validation Apple de la v1)
- Notifications push natives via APNs (memes evenements que la PWA).
- Cote Apple, a preparer dans le compte developpeur :
  1. Activer la capability "Push Notifications" sur l'App ID (et dans Xcode sur la cible).
  2. Creer une cle d'authentification APNs (Apple Developer > Certificates, Identifiers & Profiles > Keys) ; noter le Key ID et le Team ID.
  3. Fournir la cle (.p8), le Key ID, le Team ID et le bundle ID pour la configuration serveur (variables d'environnement APNs).
- Le serveur possede deja le point d'envoi (file de push unifiee) ; il restera a ajouter le transport APNs et l'enregistrement des jetons d'appareil.
