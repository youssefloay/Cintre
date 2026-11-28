# Activation des intégrations Cintre

La production est sur https://cintre-nu.vercel.app. Les variables sensibles restent exclusivement dans Vercel (type Secret, Production). Ne jamais les publier dans GitHub.

## Resend
Créer un compte dédié. Vérifier un domaine que Cintre possède dans Resend et ajouter les enregistrements DNS demandés. Créer une clé API d'envoi limitée au domaine, puis configurer RESEND_API_KEY et EMAIL_FROM (par exemple Cintre <contact@votre-domaine>). Pour les tests uniquement, l'expéditeur onboarding@resend.dev est limité aux destinataires autorisés par Resend. La file d'e-mails utilise un identifiant idempotent pour chaque envoi. Vérifier la réception confirmation, alerte, mot de passe oublié et expiration. CRON_SECRET doit être défini pour la maintenance quotidienne.

## Google et Apple
- Supabase > Authentication > URL Configuration : Site URL https://cintre-nu.vercel.app ; redirect URLs https://cintre-nu.vercel.app/api/oauth/callback.
- Google Auth Platform : OAuth Web client, origine https://cintre-nu.vercel.app, redirect URI https://pqlidfgfgfuobsmdmlhp.supabase.co/auth/v1/callback. Renseigner identifiant et secret dans Supabase > Auth > Providers > Google.
- Apple Developer : configurer Sign in with Apple, Services ID web, domaine et callback, clé .p8, secret signé selon la documentation, rotation avant expiration. Renseigner la configuration dans Supabase > Auth > Providers > Apple.
- Vercel : SUPABASE_PUBLISHABLE_KEY (clé publique), OAUTH_COOKIE_SECRET (aléatoire, au moins 32 caractères), ENABLE_GOOGLE_LOGIN=1 et ENABLE_APPLE_LOGIN=1 uniquement après activation et tests. Le flux PKCE conserve les vérificateurs dans des cookies signés HttpOnly et crée une session Cintre. Les comptes existants par e-mail ne sont pas liés implicitement à un fournisseur externe. L'utilisateur complète son profil au premier accès.
- iOS natif : Google/Apple doivent utiliser une session système ou SDK natif, pas un navigateur embarqué ; implémenter le retour natif et la révocation Apple lors de la suppression avant soumission App Store. Le flux actuellement implémenté est WEB seulement.

## Web Push
Générer une paire VAPID une seule fois : `node --input-type=module -e "import {generateVAPIDKeys} from 'web-push'; console.log(generateVAPIDKeys())"` (ne jamais coller la clé privée dans un chat ou GitHub).
Dans Vercel, ajouter VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (Secret), VAPID_SUBJECT (URL HTTPS du site ou adresse mail de contact). Redéployer. Les abonnements sont privés, avec autorisation par appareil et désabonnement. La notification envoyée est générique, sans prix, nom, code de retrait ou donnée personnelle sur écran verrouillé. La livraison utilise une file côté serveur. Tester Android/Chrome et PWA iOS installée à l'écran d'accueil (iOS 16.4+). Sur un IPA natif, APNs et les autorisations natives restent à intégrer.

## Admin
Créer un compte standard avec la vraie adresse administrateur, valider l'identité du propriétaire, puis promouvoir exactement ce compte à l'aide d'une requête SQL administrateur exécutée une fois ; ne jamais exposer un endpoint de promotion public. L'admin doit actualiser ou se reconnecter. Activer une protection renforcée et documenter les accès avant le pilote.

## Google Maps
Activer Maps JavaScript API dans le projet Google Cloud, créer une clé navigateur et restreindre la clé aux hôtes de production et de preview autorisés ainsi qu'à Maps JavaScript API. Ajouter GOOGLE_MAPS_BROWSER_KEY dans Vercel, avec une clé distincte par environnement. La clé navigateur est publique par conception, n'utiliser aucune clé serveur. Google permet une clé de démonstration pour prototyper ; la clé normalisée requiert un projet facturation. Configurer les quotas/alertes de budget avant la mise en service. Les points sont les coordonnées déjà enregistrées par les boutiques ; la recherche d'adresse et le géocodage automatique ne sont pas intégrés. Le script n'est chargé que sur la page Friperies. La carte indicative et les liens Google Maps restent utilisables sans clé.
