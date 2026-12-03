import { useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "./services/firebase";
import { Login } from "./pages/Login";
import { ProductsStock } from "./pages/ProductsStock";
import "./App.css"

export default function App() {
  const [user, setUser] = useState(null);

  async function handleLogout() {
    await signOut(auth);
    localStorage.removeItem("token");
    setUser(null);
  }

  if (!user) {
    return <Login onLoginSuccess={(loggedUser) => setUser(loggedUser)} />;
  }

  return <ProductsStock user={user} onLogout={handleLogout} />;
}