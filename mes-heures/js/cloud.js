// Sauvegarde en ligne : connexion Google et copie des données dans Firestore.
// Les données restent aussi sur le téléphone (localStorage) pour marcher sans réseau.

// ----- Configuration du projet Firebase (copiée depuis la console) -----
const firebaseConfig = {
  apiKey: "AIzaSyCLFHXGTerCo_n_xbAEm-yn4eUg2Mmyjz4",
  authDomain: "farting-match.firebaseapp.com",
  projectId: "farting-match",
  storageBucket: "farting-match.firebasestorage.app",
  messagingSenderId: "887624470960",
  appId: "1:887624470960:web:9eb650c0a74396940a8675",
  measurementId: "G-EY41GQBDH6",
};

// ----- État -----
const LIEN = "mes-heures-cloud-lie"; // mémorise le compte déjà relié sur ce téléphone
let db = null;
let utilisateur = null;
let minuteur = null;

// Renvoie l'emplacement des données de l'utilisateur dans Firestore :
// collection "utilisateurs", un document par personne.
function maFiche() {
  return db.collection("utilisateurs").doc(utilisateur.uid);
}

// Vrai si ce téléphone est déjà relié au compte connecté.
function estRelie() {
  try {
    return !!utilisateur && localStorage.getItem(LIEN) === utilisateur.uid;
  } catch (e) {
    return false;
  }
}

// ----- Envoi des données -----
// Appelée à chaque enregistrement (voir localSave dans stockage.js).
// On attend 1,5 seconde pour regrouper les modifications rapprochées.
function cloudSoon() {
  if (!estRelie()) return;
  clearTimeout(minuteur);
  minuteur = setTimeout(cloudEnvoyer, 1500);
}

function cloudEnvoyer() {
  if (!estRelie()) return;
  // JSON.parse(JSON.stringify(...)) retire les valeurs "undefined", que Firestore refuse.
  const donnees = JSON.parse(JSON.stringify({ settings: S, days: DAYS }));
  donnees.maj = firebase.firestore.FieldValue.serverTimestamp();
  maFiche()
    .set(donnees)
    .then(() => cloudAfficher("ok"))
    .catch(() => cloudAfficher("erreur"));
}

// ----- Première connexion sur ce téléphone -----
// S'il existe déjà des données en ligne (téléphone vidé, nouveau téléphone),
// on les récupère et on les mélange avec celles du téléphone.
async function cloudRelier() {
  const fiche = await maFiche().get();
  if (fiche.exists) {
    const enLigne = fiche.data();
    S = mergeSettings(enLigne.settings);
    // Toutes les journées des deux côtés ; si un jour existe des deux côtés,
    // on garde la version du téléphone.
    DAYS = { ...(enLigne.days || {}), ...DAYS };
  }
  localStorage.setItem(LIEN, utilisateur.uid);
  localSave(); // enregistre sur le téléphone...
  cloudEnvoyer(); // ...et en ligne tout de suite
  go(screen); // rafraîchit l'écran affiché
  if (fiche.exists) toast("Vos données en ligne ont été récupérées");
}

// ----- Connexion et déconnexion -----
function cloudConnexion() {
  const google = new firebase.auth.GoogleAuthProvider();
  firebase
    .auth()
    .signInWithPopup(google)
    .catch(() =>
      toast("La connexion n’a pas abouti. Réessayez avec du réseau."),
    );
}

function cloudDeconnexion() {
  if (
    !confirm(
      "Arrêter la sauvegarde en ligne sur ce téléphone ?\nVos données restent sur le téléphone et en ligne.",
    )
  )
    return;
  try {
    localStorage.removeItem(LIEN);
  } catch (e) {}
  firebase.auth().signOut();
}

// Appelée par Firebase à l'ouverture de l'appli et à chaque connexion ou déconnexion.
async function cloudChangement(u) {
  utilisateur = u;
  if (u) {
    try {
      if (!estRelie()) await cloudRelier();
      else cloudEnvoyer(); // renvoie ce qui n'a pas pu partir la dernière fois
    } catch (e) {
      cloudAfficher("erreur");
      return;
    }
  }
  cloudAfficher(u ? "ok" : "");
}

// ----- Affichage dans Réglages -----
function cloudAfficher(etat) {
  const info = $("cloudInfo"),
    bouton = $("cloudBtn");
  if (!db) {
    info.textContent = "Sauvegarde en ligne indisponible pour le moment.";
    bouton.hidden = true;
    return;
  }
  bouton.hidden = false;
  if (!utilisateur) {
    info.textContent =
      "Désactivée : vos données sont seulement sur ce téléphone.";
    bouton.textContent = "Activer la sauvegarde en ligne";
    bouton.onclick = cloudConnexion;
    return;
  }
  info.textContent =
    etat === "erreur"
      ? "Connecté (" +
        utilisateur.email +
        "). Envoi en attente : il partira avec du réseau."
      : "Activée pour " +
        utilisateur.email +
        ". Chaque modification est copiée en ligne.";
  bouton.textContent = "Arrêter la sauvegarde en ligne";
  bouton.onclick = cloudDeconnexion;
}

// ----- Démarrage -----
try {
  firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
  firebase.auth().onAuthStateChanged(cloudChangement);
} catch (e) {
  db = null;
}
cloudAfficher("");
