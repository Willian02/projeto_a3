import { useState } from "react";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth } from "../services/firebase";
import { getMe } from "../services/api";

export function Login({ onLoginSuccess }) {
    const [isRegister, setIsRegister] = useState(false);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            let userCredential;

            if (isRegister) {
                userCredential = await createUserWithEmailAndPassword(auth, email, password);
                if (name.trim()) {
                    await updateProfile(userCredential.user, { displayName: name.trim() });
                }
            } else {
                userCredential = await signInWithEmailAndPassword(auth, email, password);
            }
    
            // Pega o Firebase ID Token (forceRefresh = true garante o nome atualizado no cadastro)
            const token = await userCredential.user.getIdToken(true);
    
            // Chama GET http://localhost:3001/api/auth/me
            const backendUser = await getMe(token);
    
            // Salva o token para usar nas próximas rotas (/users, /products, /categories)
            localStorage.setItem("token", token);
    
            if (onLoginSuccess) {
                onLoginSuccess(backendUser, token);
            }
        } catch (err) {
            setError(err.message || "Falha na autenticação");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={{ maxWidth: 380, margin: "60px auto", fontFamily: "sans-serif" }}>
            <h2>{isRegister ? "Criar conta" : "Entrar"}</h2>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {isRegister && (
                    <input
                        type="text"
                        placeholder="Seu nome"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                    />
                )}

                <input
                    type="email"
                    placeholder="E-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />

                <input
                    type="password"
                    placeholder="Senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                />

                {error && <p style={{ color: "red", margin: 0 }}>{error}</p>}

                <button type="submit" disabled={loading}>
                    {loading ? "Aguarde..." : isRegister ? "Cadastrar" : "Entrar"}
                </button>
            </form>
    
            <button
                type="button"
                onClick={() => {
                    setIsRegister(!isRegister);
                    setError("");
                }}
                style={{ marginTop: 12, background: "none", border: "none", color: "#0066cc", cursor: "pointer" }}
            >
                {isRegister ? "Já tenho conta. Entrar" : "Não tem conta? Cadastre-se"}
            </button>
        </div>
    );
}