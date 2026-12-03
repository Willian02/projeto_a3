import { useEffect, useMemo, useState } from "react";
import {
  createCategory,
  createProduct,
  deleteProduct,
  fetchCategories,
  fetchProducts,
  updateProduct,
} from "../services/api";

const INITIAL_FORM = {
  name: "",
  categoryId: "",
  unitPrice: "",
  unitType: "un",
  quantity: "",
  minimumQuantity: "",
  maximumQuantity: "",
};

function getStockStatus(product) {
  const qty = Number(product.quantity ?? 0);
  const minQty = Number(product.minimumQuantity ?? 0);

  if (qty <= 0) {
    return { label: "Sem estoque", className: "badge badge-out" };
  }
  if (minQty > 0 && qty <= minQty) {
    return { label: "Estoque baixo", className: "badge badge-low" };
  }
  return { label: "Disponível", className: "badge badge-ok" };
}

function formatCurrency(value) {
  const num = Number(value ?? 0);
  return num.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function ProductsStock({ user, onLogout }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchName, setSearchName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Estado do formulário de Criar / Editar Produto
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  // Estado do formulário de Criar Categoria
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);
  const [categoryError, setCategoryError] = useState("");

  async function loadData(nameFilter = searchName) {
    setLoading(true);
    setError("");

    try {
      const [categoriesData, productsData] = await Promise.all([
        fetchCategories(),
        fetchProducts({ offset: 0, limit: 100, name: nameFilter }),
      ]);

      setCategories(categoriesData);
      setProducts(productsData);
      return categoriesData;
    } catch (err) {
      setError(err.message || "Erro ao buscar dados do estoque");
      return [];
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData("");
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData(searchName);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchName]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "ALL") {
      return products;
    }
    return products.filter(
      (item) => String(item.categoryId) === String(selectedCategory)
    );
  }, [products, selectedCategory]);

  const stats = useMemo(() => {
    const totalItems = filteredProducts.length;
    const totalUnits = filteredProducts.reduce(
      (acc, item) => acc + Number(item.quantity ?? 0),
      0
    );
    const lowOrOut = filteredProducts.filter((item) => {
      const qty = Number(item.quantity ?? 0);
      const minQty = Number(item.minimumQuantity ?? 0);
      return qty <= 0 || (minQty > 0 && qty <= minQty);
    }).length;

    return { totalItems, totalUnits, lowOrOut };
  }, [filteredProducts]);

  function openCreateCategory() {
    setCategoryName("");
    setCategoryError("");
    setShowCategoryForm(true);
  }

  function closeCategoryForm() {
    setShowCategoryForm(false);
    setCategoryName("");
    setCategoryError("");
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    setCategoryError("");

    if (!categoryName.trim()) {
      setCategoryError("Digite o nome da categoria.");
      return;
    }

    setSavingCategory(true);

    try {
      const created = await createCategory({ name: categoryName.trim() });
      const updatedCategories = await loadData(searchName);

      if (created?.id) {
        setForm((prev) => ({ ...prev, categoryId: created.id }));
      } else if (updatedCategories.length > 0) {
        const match = updatedCategories.find(
          (c) => c.name.toLowerCase() === categoryName.trim().toLowerCase()
        );
        if (match) {
          setForm((prev) => ({ ...prev, categoryId: match.id }));
        }
      }

      closeCategoryForm();
    } catch (err) {
      setCategoryError(err.message || "Erro ao criar categoria");
    } finally {
      setSavingCategory(false);
    }
  }

  function openCreateForm() {
    setEditingId(null);
    setFormError("");
    setForm({
      ...INITIAL_FORM,
      categoryId:
        selectedCategory !== "ALL"
          ? selectedCategory
          : categories[0]?.id || "",
    });
    setShowForm(true);
  }

  function openEditForm(product) {
    setEditingId(product.id);
    setFormError("");
    setForm({
      name: product.name ?? "",
      categoryId: product.categoryId ?? "",
      unitPrice: product.unitPrice ?? "",
      unitType: product.unitType ?? "un",
      quantity: product.quantity ?? "",
      minimumQuantity: product.minimumQuantity ?? "",
      maximumQuantity: product.maximumQuantity ?? "",
    });
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setFormError("");
    setForm(INITIAL_FORM);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    setFormError("");
    setSaving(true);

    const payload = {
      name: form.name.trim(),
      categoryId: form.categoryId,
      unitPrice: Number(form.unitPrice),
      unitType: form.unitType,
      quantity: Number(form.quantity),
      minimumQuantity:
        form.minimumQuantity === "" ? undefined : Number(form.minimumQuantity),
      maximumQuantity:
        form.maximumQuantity === "" ? undefined : Number(form.maximumQuantity),
    };

    try {
      if (editingId) {
        await updateProduct(editingId, payload);
      } else {
        await createProduct(payload);
      }

      closeForm();
      await loadData(searchName);
    } catch (err) {
      setFormError(err.message || "Erro ao salvar produto");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Deseja realmente excluir "${product.name}"?`
    );
    if (!confirmed) return;

    setError("");
    setDeletingId(product.id);

    try {
      await deleteProduct(product.id);
      if (editingId === product.id) {
        closeForm();
      }
      await loadData(searchName);
    } catch (err) {
      setError(err.message || "Erro ao excluir produto");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="app-layout">
      <header className="topbar">
        <div className="topbar-brand">
          <span>📦</span>
          <span>EstoquePro</span>
        </div>

        <nav className="topbar-nav">
          <button type="button" className="nav-tab active">
            Consultar Produtos
          </button>
        </nav>

        <div className="topbar-user">
          <span>{user?.name || user?.email}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onLogout}
          >
            Sair
          </button>
        </div>
      </header>

      <main className="container">
        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Produtos listados</div>
            <div className="stat-value">{stats.totalItems}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Unidades em estoque</div>
            <div className="stat-value">{stats.totalUnits}</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Baixo / Zerado</div>
            <div className="stat-value">{stats.lowOrOut}</div>
          </div>
        </section>

        {showCategoryForm && (
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">Nova Categoria</h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={closeCategoryForm}
              >
                Fechar
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="form-stack">
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="cat-name">Nome da categoria</label>
                  <input
                    id="cat-name"
                    type="text"
                    placeholder="Ex.: Periféricos, Bebidas, Ferramentas..."
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    required
                  />
                </div>
              </div>

              {categoryError && (
                <div className="alert-error">{categoryError}</div>
              )}

              <div className="actions-group">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingCategory}
                >
                  {savingCategory ? "Criando..." : "Salvar categoria"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeCategoryForm}
                  disabled={savingCategory}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </section>
        )}

        {showForm && (
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                {editingId ? "Editar Produto" : "Novo Produto"}
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={closeForm}
              >
                Cancelar
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="form-stack">
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="prod-name">Nome do produto</label>
                  <input
                    id="prod-name"
                    name="name"
                    type="text"
                    placeholder="Ex.: Teclado Mecânico"
                    value={form.name}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="prod-category">Categoria</label>
                  <div className="actions-group">
                    <select
                      id="prod-category"
                      name="categoryId"
                      value={form.categoryId}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Selecione uma categoria</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={openCreateCategory}
                      title="Criar nova categoria"
                    >
                      + Cat.
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="prod-price">Preço unitário (R$)</label>
                  <input
                    id="prod-price"
                    name="unitPrice"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={form.unitPrice}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="prod-unit">Unidade</label>
                  <select
                    id="prod-unit"
                    name="unitType"
                    value={form.unitType}
                    onChange={handleChange}
                    required
                  >
                    <option value="un">un</option>
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="l">l</option>
                    <option value="ml">ml</option>
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="prod-qty">Quantidade atual</label>
                  <input
                    id="prod-qty"
                    name="quantity"
                    type="number"
                    step="any"
                    min="0"
                    placeholder="0"
                    value={form.quantity}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="prod-min">Quantidade mínima</label>
                  <input
                    id="prod-min"
                    name="minimumQuantity"
                    type="number"
                    step="any"
                    min="0"
                    placeholder="Opcional"
                    value={form.minimumQuantity}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="prod-max">Quantidade máxima</label>
                  <input
                    id="prod-max"
                    name="maximumQuantity"
                    type="number"
                    step="any"
                    min="0"
                    placeholder="Opcional"
                    value={form.maximumQuantity}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {formError && <div className="alert-error">{formError}</div>}

              <div className="actions-group">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving
                    ? "Salvando..."
                    : editingId
                      ? "Salvar alterações"
                      : "Criar produto"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Consulta de Produtos</h2>
            <div className="actions-group">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => loadData(searchName)}
                disabled={loading}
              >
                {loading ? "Atualizando..." : "Atualizar"}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={openCreateCategory}
              >
                + Nova categoria
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={openCreateForm}
              >
                + Novo produto
              </button>
            </div>
          </div>

          <div className="toolbar">
            <div className="form-group search-input">
              <label htmlFor="search-product">Buscar por nome</label>
              <input
                id="search-product"
                type="text"
                placeholder="Ex.: Teclado, Mouse..."
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
              />
            </div>

            <div className="form-group search-input">
              <label htmlFor="category-filter">Categoria</label>
              <select
                id="category-filter"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="ALL">Todas as categorias</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                    {typeof cat.productCount === "number"
                      ? ` (${cat.productCount})`
                      : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="alert-error" style={{ marginBottom: 16 }}>
              {error}
            </div>
          )}

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Categoria</th>
                  <th>Preço Unit.</th>
                  <th>Qtd.</th>
                  <th>Mín. / Máx.</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="empty-state">
                      Carregando produtos...
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="empty-state">
                      Nenhum produto encontrado para o filtro selecionado.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product) => {
                    const status = getStockStatus(product);
                    const isDeleting = deletingId === product.id;

                    return (
                      <tr key={product.id}>
                        <td>
                          <strong>{product.name}</strong>
                        </td>
                        <td>{product.categoryName || "Sem categoria"}</td>
                        <td>{formatCurrency(product.unitPrice)}</td>
                        <td>
                          {product.quantity} {product.unitType}
                        </td>
                        <td>
                          {product.minimumQuantity ?? "-"} /{" "}
                          {product.maximumQuantity ?? "-"}
                        </td>
                        <td>
                          <span className={status.className}>{status.label}</span>
                        </td>
                        <td>
                          <div className="actions-group">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEditForm(product)}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(product)}
                              disabled={isDeleting}
                            >
                              {isDeleting ? "Excluindo..." : "Excluir"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}