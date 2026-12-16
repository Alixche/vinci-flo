// Sauvegarde en ligne : connexion Google et copie des données dans Firestore.
// Même base et même format que l'appli web : utilisateurs/{uid} = { settings, days, maj }.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { GoogleSignin, isSuccessResponse } from "@react-native-google-signin/google-signin";
import { initializeApp } from "firebase/app";
import { Auth, getAuth, GoogleAuthProvider, signInWithCredential, signOut } from "firebase/auth";
import { doc, Firestore, getDoc, getFirestore, serverTimestamp, setDoc } from "firebase/firestore";
import { Platform } from "react-native";
import { firebaseConfig, WEB_CLIENT_ID } from "./config";
import { mergeSettings, notifier, st, surEnregistrement } from "./store";

const LIEN = "mes-heures-cloud-lie"; // identifiant du compte relié à ce téléphone

export const cloud = {
  dispo: false,  // Firebase a pu démarrer
  lien: "",      // compte relié à ce téléphone (même sans réseau)
  uid: "",       // compte connecté pour cette ouverture de l'appli
  email: "",
  statut: "" as "" | "ok" | "attente" | "erreur",
  occupe: false,
};

let auth: Auth;
let db: Firestore;

const fiche = () => doc(db, "utilisateurs", cloud.uid);
const estRelie = () => !!cloud.uid && cloud.lien === cloud.uid;

// ----- Envoi des données -----
async function envoyer() {
  if (!estRelie()) return;
  cloud.statut = "attente";
  notifier();
  try {
    // JSON.parse(JSON.stringify(...)) retire les valeurs "undefined", que Firestore refuse.
    const donnees = JSON.parse(JSON.stringify({ settings: st.S, days: st.DAYS }));
    await setDoc(fiche(), { ...donnees, maj: serverTimestamp() });
    cloud.statut = "ok";
  } catch (e) {
    cloud.statut = "erreur";
  }
  notifier();
}

// ----- Première connexion sur ce téléphone -----
// S'il existe déjà des données en ligne, on les récupère et on les mélange
// avec celles du téléphone (si un jour existe des deux côtés, on garde le téléphone).
async function relier() {
  const f = await getDoc(fiche());
  if (f.exists()) {
    const enLigne: any = f.data();
    st.S = mergeSettings(enLigne.settings);
    st.DAYS = { ...(enLigne.days || {}), ...st.DAYS };
  }
  cloud.lien = cloud.uid;
  await AsyncStorage.setItem(LIEN, cloud.uid);
  notifier();
  await envoyer();
  return f.exists();
}

// Ouvre la session Firebase avec le jeton donné par Google.
async function session(idToken: string | null) {
  if (!idToken) throw new Error("pas de jeton");
  const res = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
  cloud.uid = res.user.uid;
  cloud.email = res.user.email || "";
  if (!estRelie()) return relier();
  await envoyer(); // renvoie ce qui n'a pas pu partir la dernière fois
  return false;
}

// ----- Bouton « Activer la sauvegarde en ligne » -----
// Renvoie un message à afficher.
export async function connecter(): Promise<string> {
  if (!cloud.dispo) return "Sauvegarde en ligne indisponible.";
  cloud.occupe = true;
  notifier();
  try {
    await GoogleSignin.hasPlayServices();
    const r = await GoogleSignin.signIn();
    if (!isSuccessResponse(r)) return "";
    const recupere = await session(r.data.idToken);
    return recupere ? "Vos données en ligne ont été récupérées." : "Sauvegarde en ligne activée.";
  } catch (e) {
    return "La connexion n’a pas abouti. Réessayez avec du réseau.";
  } finally {
    cloud.occupe = false;
    notifier();
  }
}

// ----- Bouton « Arrêter la sauvegarde en ligne » -----
export async function deconnecter() {
  await AsyncStorage.removeItem(LIEN);
  Object.assign(cloud, { lien: "", uid: "", email: "", statut: "" });
  notifier();
  try { await GoogleSignin.signOut(); } catch (e) {}
  try { await signOut(auth); } catch (e) {}
}

// ----- Démarrage de l'appli (après le chargement des données du téléphone) -----
export async function demarrerCloud() {
  if (Platform.OS === "web") return;
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
    cloud.dispo = true;
  } catch (e) {
    cloud.dispo = false;
    notifier();
    return;
  }
  // À chaque enregistrement sur le téléphone, on envoie aussi en ligne (si relié).
  let minuteur: ReturnType<typeof setTimeout> | undefined;
  surEnregistrement(() => {
    clearTimeout(minuteur);
    minuteur = setTimeout(envoyer, 1500);
  });
  cloud.lien = (await AsyncStorage.getItem(LIEN)) || "";
  notifier();
  // Déjà relié : on se reconnecte sans rien demander.
  if (cloud.lien) {
    try {
      const r = await GoogleSignin.signInSilently();
      if (r.type === "success") await session(r.data.idToken);
    } catch (e) {
      // Pas de réseau : les données partiront à la prochaine ouverture.
    }
    notifier();
  }
}
