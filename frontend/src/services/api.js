import { auth } from "./firebase";

const API_URL = "http://localhost:3001/api";

async function getAuthHeaders() {
  const token =
    (await auth.currentUser?.getIdToken()) || localStorage.getItem("token");

  if (!token) {
    throw new Error("Sessão expirada. Faça login novamente.");
  }

  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

export async function getMe(explicitToken) {
  const headers = explicitToken
    ? {
        Authorization: `Bearer ${explicitToken}`,
        "Content-Type": "application/json",
      }
    : await getAuthHeaders();

  const response = await fetch(`${API_URL}/auth/me`, {
    method: "GET",
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao autenticar no servidor");
  }

  return data.data;
}

export async function createCategory(payload) {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/categories`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao criar categoria");
  }

  return data.data;
}

export async function fetchCategories() {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/categories?includeProductCount=true`, {
    method: "GET",
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao carregar categorias");
  }

  return data.data || [];
}

export async function fetchProducts({ offset = 0, limit = 50, name = "" } = {}) {
  const headers = await getAuthHeaders();
  const params = new URLSearchParams({
    offset: String(offset),
    limit: String(limit),
  });

  if (name.trim()) {
    params.set("name", name.trim());
  }

  const response = await fetch(`${API_URL}/products?${params.toString()}`, {
    method: "GET",
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao carregar produtos");
  }

  return data.data || [];
}

export async function createProduct(payload) {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/products`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao criar produto");
  }

  return data.data;
}

export async function updateProduct(id, payload) {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/products/${id}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao atualizar produto");
  }

  return data.data;
}

export async function deleteProduct(id) {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_URL}/products/${id}`, {
    method: "DELETE",
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Erro ao excluir produto");
  }

  return data.data;
}