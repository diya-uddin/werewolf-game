export const firebaseConfig = {
  apiKey: "AIzaSyBGu88WT79s3lKGI5bfSg4kVYt75LWeL40",
  authDomain: "werewolf-online-8ae81.firebaseapp.com",
  databaseURL: "https://werewolf-online-8ae81-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "werewolf-online-8ae81",
  storageBucket: "werewolf-online-8ae81.firebasestorage.app",
  messagingSenderId: "722200591362",
  appId: "1:722200591362:web:9c405f474ca3882383bb1b",
  measurementId: "G-L6EEXQ8Z3J"
};

export function isFirebaseConfigured() {
  return (
    firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== "YOUR_API_KEY" &&
    firebaseConfig.databaseURL &&
    !firebaseConfig.databaseURL.includes("YOUR_PROJECT_ID")
  );
}
