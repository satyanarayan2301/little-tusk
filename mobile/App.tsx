import { Sniglet_400Regular, Sniglet_800ExtraBold, useFonts } from "@expo-google-fonts/sniglet";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { HomeScreen } from "./src/screens/HomeScreen";
import { C } from "./src/ui/theme";

export default function App() {
  const [fontsLoaded] = useFonts({ Sniglet_400Regular, Sniglet_800ExtraBold });
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: C.kraft }}>{fontsLoaded ? <HomeScreen /> : null}</View>
    </SafeAreaProvider>
  );
}
