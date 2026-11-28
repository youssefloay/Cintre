# Cintre — conformité et préparation App Store

État du pilote, 28 novembre 2026. Ce document est une checklist technique, pas une validation juridique ni une garantie App Review.

## Déjà intégré

- Formulaire client : prénom, nom, e-mail, mot de passe confirmé, téléphone, ville et code postal facultatifs ; acceptation des conditions enregistrée avec version/date.
- Formulaire professionnel : responsable, raison sociale, nom commercial, SIRET au format 14 chiffres, adresse, téléphone, ville/code postal, contact professionnel et site facultatifs, déclaration de conformité. Admin seul voit les détails privés au moment de la modération. Le format SIRET n'est pas une vérification de registre.
- Politique de confidentialité et conditions accessibles avant inscription, brouillons identifiés.
- Profil modifiable, export, suppression/anonymisation client, initiation de suppression pro/admin dans l'app et journal admin. Le processus de traitement définitif des demandes pro/admin reste à organiser.
- Aucune collecte de date de naissance, genre, pièce d'identité ou IBAN dans ce formulaire ; pas de tracking publicitaire ajouté. Les alertes et e-mails de service sont configurables.
- RLS sur les tables ; données d'annonces et photos publiques distinctes des informations de compte.

## Avant le lancement européen

- Renseigner l'identité juridique de Cintre, siège, immatriculation, directeur de publication, contacts support/confidentialité, hébergeurs et coordonnées, médiateur de la consommation si applicable.
- Faire vérifier les CGU/CGV, modèle de réservation sans paiement et obligations de la marketplace par un professionnel : contrat, garanties légales, droit de rétractation lorsqu'il s'applique, prix, litiges, réclamations, transparence des commissions et classement.
- Définir registre de traitements, bases légales, durées de conservation par finalité, gestion des droits, sous-traitants et transferts internationaux. Vérifier DPA et localisation de Vercel, Supabase, Resend, Stripe ; procédure incidents et sauvegardes.
- Vérifier l'applicabilité du DSA (notamment article 30 et exceptions de l'article 29 selon la taille et le modèle). Si applicable, vérifier les professionnels avant publication, collecter les informations nécessaires par un canal sécurisé et afficher les informations requises. Ne pas demander pièce d'identité ni IBAN sur un simple formulaire public. Mettre en place procédures de signalement, traitement et contestation.
- Vérifier si DAC7 s'applique à l'activité, et obligations fiscales/TVA, accessibilité et sécurité des produits selon le modèle et la taille.
- Prévoir consentement séparé et retrait facile si marketing, cookies non nécessaires ou tracking sont ajoutés ; pas de consentement global forcé aux traitements non nécessaires.
- Tester et documenter la suppression effective de compte et des données non nécessaires, y compris fichiers, journaux, prestataires et demandes professionnelles.

## App Store / iOS

- [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) : compléter l'app et fournir un compte de démonstration pour le reviewer, URLs support/confidentialité finales et métadonnées exactes.
- [Account deletion](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/) : suppression depuis l'app et traitement effectif des demandes ; préciser les données légalement retenues. Si Sign in with Apple est implémenté, révoquer les tokens à la suppression.
- 4.2 : l'enveloppe WKWebView seule peut être refusée ; ajouter une vraie valeur native (scan QR de retrait, partage, notifications, gestion hors ligne, navigation et accessibilité natives), tester iPhone et iPad.
- 4.8 : si connexion sociale tierce introduite, proposer l'option de connexion équivalente conforme (sauf exception applicable).
- 3.1.3(e) : paiement de biens physiques hors IAP ; Stripe uniquement après configuration et validation du parcours réel.
- 1.2 : signalement, modération des annonces, traitement rapide, blocage des abus et coordonnées de contact.
- 5.1 : déclarations App Privacy exactes dans App Store Connect, politique de confidentialité publique, permissions justifiées, aucun tracking non déclaré ; ATT si tracking applicable ; manifeste de confidentialité si API/SDK concerné.
- Disponibilité commerciale UE : vérifier statut de trader et exigences de coordonnées dans App Store Connect.
- Apple Developer, identifiant bundle, signature, certificat, profils, archive, TestFlight, captures iPhone/iPad, versions FR/EN et test réel. Ne pas soumettre une app avec catalogue vide ou service non configuré.

Sources : [CNIL RGPD](https://www.cnil.fr/fr/passer-laction/rgpd-les-premieres-etapes), [DSA règlement UE 2022/2065](https://eur-lex.europa.eu/eli/reg/2022/2065), Apple références ci-dessus.
