import Constants from "expo-constants";
import { Platform } from "react-native";

const productionUrl = "https://pawrescue-api-kenath07.onrender.com/api";

const resolveDevHost = () => {
	const hostUri =
		Constants.expoConfig?.hostUri ||
		Constants.expoConfig?.debuggerHost ||
		Constants.manifest?.debuggerHost;

	if (!hostUri) {
		return null;
	}

	const host = hostUri.split(":")[0];
	return `http://${host}:3001/api`;
};

const localFallback = Platform.select({
	ios: "http://localhost:3001/api",
	android: "http://10.0.2.2:3001/api",
	default: "http://localhost:3001/api",
});

const localDevelopmentUrl = resolveDevHost() || localFallback;
const isDevBuild =
	typeof __DEV__ !== "undefined" ? __DEV__ : process.env.NODE_ENV !== "production";
// Local API is only allowed in development. Release builds always use the
// deployed API, even if EXPO_PUBLIC_USE_LOCAL_API is left on in a local .env.
const useLocalApi =
	isDevBuild && process.env.EXPO_PUBLIC_USE_LOCAL_API === "true";

export const API_BASE_URL = (
	process.env.EXPO_PUBLIC_API_URL ||
	(useLocalApi ? localDevelopmentUrl : productionUrl)
).replace(/\/+$/, "");
export const PAYHERE_NOTIFY_URL = `${API_BASE_URL}/payments/notify`;
export const GOOGLE_MAPS_API_KEY =
	process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";
