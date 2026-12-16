// Structure de l'appli : chargement des données, puis 3 onglets.
import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, ColorValue, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { demarrerCloud } from "../lib/cloud";
import { charger, useStore } from "../lib/store";
import { C, Toast } from "../lib/ui";

// Petite icône d'onglet en texte (pas besoin d'images).
const icone = (t: string) => ({ color }: { color: ColorValue }) => <Text style={{ color, fontSize: 20 }}>{t}</Text>;

export default function Layout() {
  const st = useStore();
  useEffect(() => {
    charger().then(demarrerCloud);
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!st.pret ? (
        <View style={{ flex: 1, backgroundColor: C.bg, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={C.night} />
        </View>
      ) : (
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <Tabs
            screenOptions={{
              headerShown: false,
              tabBarActiveTintColor: C.night,
              tabBarInactiveTintColor: C.muted,
              tabBarStyle: { backgroundColor: C.surface, borderTopColor: C.line },
              sceneStyle: { backgroundColor: C.bg },
            }}>
            <Tabs.Screen name="index" options={{ title: "Journée", tabBarIcon: icone("◷") }} />
            <Tabs.Screen name="mois" options={{ title: "Mois", tabBarIcon: icone("▦") }} />
            <Tabs.Screen name="reglages" options={{ title: "Réglages", tabBarIcon: icone("⚙") }} />
          </Tabs>
          <Toast />
        </View>
      )}
    </SafeAreaProvider>
  );
}
